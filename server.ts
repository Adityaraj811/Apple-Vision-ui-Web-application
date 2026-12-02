import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// In-memory store for OAuth token acquired via GitHub OAuth popup flow
let oauthAccessToken: string | null = null;
let oauthUsername: string | null = null;

const DEFAULT_REPO_OWNER = 'Adityaraj811';
const DEFAULT_REPO_NAME = 'Apple-Vision-ui-Web-application';
const DEFAULT_BRANCH = 'main';

function getActiveGitHubToken(): string | null {
  if (oauthAccessToken) return oauthAccessToken;
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim() !== '') {
    return process.env.GITHUB_TOKEN.trim();
  }
  return null;
}

// --- Security guards -------------------------------------------------------
// The push endpoint commits with the *server's* GitHub token. If this server is
// deployed publicly, any visitor could otherwise write to the repo. Write/OAuth
// routes are therefore limited to local requests unless explicitly enabled.
const REMOTE_GITHUB_WRITE_ENABLED = process.env.ALLOW_REMOTE_GITHUB_PUSH === 'true';
const SAFE_NAME = /^[A-Za-z0-9_.-]{1,100}$/;
const SAFE_BRANCH = /^(?!.*\.\.)[A-Za-z0-9_./-]{1,200}$/;
const pendingOAuthStates = new Set<string>();

function isLoopback(req: express.Request): boolean {
  const addr = req.socket.remoteAddress || '';
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function requireGitHubWriteAccess(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (REMOTE_GITHUB_WRITE_ENABLED || isLoopback(req)) {
    next();
    return;
  }
  res.status(403).json({
    error:
      'GitHub push is only available when running locally. Set ALLOW_REMOTE_GITHUB_PUSH=true to enable it on a deployed server (not recommended for public sites).',
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function getRedirectUri(): string {
  const baseUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  return `${baseUrl}/auth/callback`;
}

// 1. Live Repository Status & Auth Check
app.get('/api/github/status', async (req, res) => {
  const owner = (req.query.owner as string) || DEFAULT_REPO_OWNER;
  const repo = (req.query.repo as string) || DEFAULT_REPO_NAME;
  if (!SAFE_NAME.test(owner) || !SAFE_NAME.test(repo)) {
    res.status(400).json({ error: 'Invalid repository owner or name.' });
    return;
  }
  const token = getActiveGitHubToken();

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'VisionOS-Spatial-UI-Studio',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const [repoResp, contentsResp, commitsResp] = await Promise.all([
      fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/contents`, { headers }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=3`, { headers }),
    ]);

    const repoData = repoResp.ok ? await repoResp.json() : null;
    const contentsData = contentsResp.ok ? await contentsResp.json() : [];
    const commitsData = commitsResp.ok ? await commitsResp.json() : [];

    res.json({
      connected: Boolean(token),
      authMethod: oauthAccessToken ? 'oauth' : process.env.GITHUB_TOKEN ? 'env_token' : 'none',
      oauthConfigured: Boolean(process.env.CLIENT_ID && process.env.CLIENT_SECRET),
      oauthUsername,
      repo: {
        owner,
        name: repo,
        fullName: `${owner}/${repo}`,
        htmlUrl: `https://github.com/${owner}/${repo}`,
        defaultBranch: repoData?.default_branch || DEFAULT_BRANCH,
        description: repoData?.description || '',
        updatedAt: repoData?.updated_at || null,
      },
      files: Array.isArray(contentsData)
        ? contentsData.map((f: { name: string; path: string; size: number; html_url: string }) => ({
            name: f.name,
            path: f.path,
            size: f.size,
            url: f.html_url,
          }))
        : [],
      recentCommits: Array.isArray(commitsData)
        ? commitsData.map((c: { sha: string; html_url: string; commit: { message: string; author: { name: string; date: string } } }) => ({
            sha: c.sha.slice(0, 7),
            message: c.commit?.message || '',
            author: c.commit?.author?.name || '',
            date: c.commit?.author?.date || '',
            url: c.html_url,
          }))
        : [],
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to inspect GitHub repository',
    });
  }
});

// 2. GitHub OAuth Popup Authorization URL Endpoint
app.get('/api/auth/url', requireGitHubWriteAccess, (req, res) => {
  const clientId = process.env.CLIENT_ID;
  if (!clientId) {
    res.status(400).json({
      error: 'CLIENT_ID is not set in environment variables. Configure CLIENT_ID and CLIENT_SECRET or GITHUB_TOKEN in AI Studio Secrets.',
    });
    return;
  }

  const redirectUri = getRedirectUri();
  // CSRF protection for the OAuth round-trip
  const state = crypto.randomBytes(16).toString('hex');
  pendingOAuthStates.add(state);
  setTimeout(() => pendingOAuthStates.delete(state), 10 * 60 * 1000).unref();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'repo',
    state,
  });

  const authUrl = `https://github.com/login/oauth/authorize?${params.toString()}`;
  res.json({ url: authUrl, redirectUri });
});

// 3. GitHub OAuth Callback Handler (Posts message to opener and closes popup)
const oauthCallbackHandler = async (req: express.Request, res: express.Response) => {
  const code = req.query.code as string | undefined;
  const clientId = process.env.CLIENT_ID;
  const clientSecret = process.env.CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    res.status(400).send('Missing OAuth code or CLIENT_ID/CLIENT_SECRET configuration.');
    return;
  }

  const state = req.query.state as string | undefined;
  if (!state || !pendingOAuthStates.has(state)) {
    res.status(400).send('Invalid or expired OAuth state. Please start the GitHub connection again.');
    return;
  }
  pendingOAuthStates.delete(state);

  try {
    const tokenResp = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: getRedirectUri(),
      }),
    });

    const tokenJson = (await tokenResp.json()) as { access_token?: string; error_description?: string };
    if (tokenJson.access_token) {
      oauthAccessToken = tokenJson.access_token;

      // Fetch authenticated user's login
      const userResp = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${oauthAccessToken}`,
          'User-Agent': 'VisionOS-Spatial-UI-Studio',
        },
      });
      if (userResp.ok) {
        const userJson = (await userResp.json()) as { login?: string };
        oauthUsername = userJson.login || null;
      }
    }

    res.send(`<!DOCTYPE html>
<html>
  <head><title>GitHub Connected</title></head>
  <body style="background:#09090b;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;">
    <script>
      if (window.opener) {
        window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, window.location.origin);
        window.close();
      } else {
        window.location.href = '/';
      }
    </script>
    <p>GitHub authentication successful. Closing window...</p>
  </body>
</html>`);
  } catch (err) {
    res
      .status(500)
      .send(`OAuth callback error: ${escapeHtml(err instanceof Error ? err.message : 'Unknown error')}`);
  }
};

app.get(['/auth/callback', '/auth/callback/'], requireGitHubWriteAccess, oauthCallbackHandler);

// 4. Push Upgraded Files Directly to Adityaraj811/Apple-Vision-ui-Web-application via GitHub Git Data API
app.post('/api/github/push', requireGitHubWriteAccess, async (req, res) => {
  const token = getActiveGitHubToken();
  if (!token) {
    res.status(401).json({
      error: 'GitHub authentication required. Please connect via GitHub OAuth or add GITHUB_TOKEN in AI Studio Secrets.',
    });
    return;
  }

  const {
    owner = DEFAULT_REPO_OWNER,
    repo = DEFAULT_REPO_NAME,
    branch = DEFAULT_BRANCH,
    commitMessage = 'feat: upgrade Apple Vision Pro UI with Three.js 3D WebGL, GSAP 3D Gaze Cursor, Dark Mode, and Haptics',
    mode = 'standalone', // 'standalone' (index.html, style.css, script.js, README.md) or 'react' (full React + Vite repo)
    files,
  } = req.body as {
    owner?: string;
    repo?: string;
    branch?: string;
    commitMessage?: string;
    mode?: 'standalone' | 'react';
    files?: Record<string, string>;
  };

  if (!SAFE_NAME.test(owner) || !SAFE_NAME.test(repo) || !SAFE_BRANCH.test(branch)) {
    res.status(400).json({ error: 'Invalid repository owner, name, or branch.' });
    return;
  }
  if (mode !== 'react' && files && typeof files === 'object') {
    const badPath = Object.keys(files).find(
      (p) => typeof files[p] !== 'string' || p.startsWith('/') || p.split('/').includes('..') || p.startsWith('.git')
    );
    if (badPath !== undefined) {
      res.status(400).json({ error: `Refusing to write unsafe file path: ${badPath}` });
      return;
    }
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'VisionOS-Spatial-UI-Studio',
  };

  try {
    // Collect files to commit
    const filesToCommit: Record<string, string> = {};

    if (mode === 'react') {
      // Read full React + Three.js + GSAP project files from workspace
      const projectPaths = [
        'index.html',
        'package.json',
        'tsconfig.json',
        'vite.config.ts',
        'metadata.json',
        'src/main.tsx',
        'src/index.css',
        'src/App.tsx',
        'src/types/theme.ts',
        'src/utils/haptics.ts',
        'src/components/VisionPro3DScene.tsx',
        'src/components/VisionOSGazeCursor.tsx',
        'src/components/InteractiveTechVisualizers.tsx',
        'src/components/OpticalStackCanvas.tsx',
        'src/components/SpatialStageCanvas.tsx',
        'src/components/ControlCenterPanel.tsx',
        'src/components/InteractiveCloserLookModal.tsx',
      ];
      for (const relPath of projectPaths) {
        const absPath = path.resolve(process.cwd(), relPath);
        if (fs.existsSync(absPath)) {
          filesToCommit[relPath] = fs.readFileSync(absPath, 'utf-8');
        }
      }
      if (files && files['README.md']) {
        filesToCommit['README.md'] = files['README.md'];
      }
    } else if (files && Object.keys(files).length > 0) {
      Object.assign(filesToCommit, files);
    }

    // Step A: Get current branch HEAD reference
    const refResp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${branch}`,
      { headers }
    );
    if (!refResp.ok) {
      const errBody = await refResp.text();
      throw new Error(`Failed to fetch branch '${branch}' on ${owner}/${repo}: ${errBody}`);
    }
    const refData = (await refResp.json()) as { object: { sha: string } };
    const latestCommitSha = refData.object.sha;

    // Step B: Get the commit object to find base_tree SHA
    const commitResp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/commits/${latestCommitSha}`,
      { headers }
    );
    const commitData = (await commitResp.json()) as { tree: { sha: string } };
    const baseTreeSha = commitData.tree.sha;

    // Step C: Create a new Git Tree with all the files inline
    const treeItems = Object.entries(filesToCommit).map(([filePath, content]) => ({
      path: filePath,
      mode: '100644',
      type: 'blob',
      content,
    }));

    const createTreeResp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/trees`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          base_tree: baseTreeSha,
          tree: treeItems,
        }),
      }
    );
    if (!createTreeResp.ok) {
      const errText = await createTreeResp.text();
      throw new Error(`Failed to create Git tree: ${errText}`);
    }
    const newTreeData = (await createTreeResp.json()) as { sha: string };

    // Step D: Create the new Commit
    const createCommitResp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/commits`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: commitMessage,
          tree: newTreeData.sha,
          parents: [latestCommitSha],
        }),
      }
    );
    if (!createCommitResp.ok) {
      const errText = await createCommitResp.text();
      throw new Error(`Failed to create Git commit: ${errText}`);
    }
    const newCommitData = (await createCommitResp.json()) as { sha: string; html_url: string };

    // Step E: Update the branch reference to point to the new commit
    const updateRefResp = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/git/refs/heads/${branch}`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          sha: newCommitData.sha,
          force: false,
        }),
      }
    );
    if (!updateRefResp.ok) {
      const errText = await updateRefResp.text();
      throw new Error(`Failed to update branch ref: ${errText}`);
    }

    res.json({
      success: true,
      commitSha: newCommitData.sha,
      commitUrl: `https://github.com/${owner}/${repo}/commit/${newCommitData.sha}`,
      repoUrl: `https://github.com/${owner}/${repo}`,
      filesPushed: Object.keys(filesToCommit),
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'GitHub push failed',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
