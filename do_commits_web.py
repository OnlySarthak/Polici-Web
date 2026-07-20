import os
import subprocess

commits = [
    {
        "date": "2026-07-18T10:15:00",
        "msg": "feat(frontend): refactor SSE chat stream handler and resolve reference errors",
        "add": ["src/api/", "src/pages/ClientDashboard.jsx", "README.md", "package.json"]
    },
    {
        "date": "2026-07-20T16:50:00",
        "msg": "style(ui): redesign assistant UI with custom Polici Owl branding and unified status loader",
        "add": ["."]
    }
]

subprocess.run(["git", "init"])
for commit in commits:
    for path in commit["add"]:
        if os.path.exists(path) or path == ".":
            subprocess.run(["git", "add", path])
    
    res = subprocess.run(["git", "diff", "--cached", "--quiet"])
    if res.returncode != 0:
        env = os.environ.copy()
        env["GIT_AUTHOR_DATE"] = commit["date"]
        env["GIT_COMMITTER_DATE"] = commit["date"]
        subprocess.run(["git", "commit", "-m", commit["msg"]], env=env)
