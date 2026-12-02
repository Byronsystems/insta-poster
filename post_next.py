"""Post the next unposted Reel from posts/queue.json, then record it as posted.

Usage: python post_next.py
Prints the Instagram link, or "QUEUE EMPTY" when everything has been posted.
The video must already be committed and pushed to the branch below so it has a public URL.
"""
import json
import subprocess
import sys
from datetime import date
from pathlib import Path

REPO = "Byronsystems/insta-poster"
BRANCH = "draft/byron-ai-branding"
QUEUE = Path(__file__).parent / "posts" / "queue.json"

items = json.loads(QUEUE.read_text())
pending = [i for i in items if not i.get("posted")]
if not pending:
    print("QUEUE EMPTY")
    sys.exit(0)

item = pending[0]
url = f"https://raw.githubusercontent.com/{REPO}/{BRANCH}/{item['file']}"
out = subprocess.run([sys.executable, "post.py", "publish-reel", url, item["caption"]],
                     capture_output=True, text=True, cwd=Path(__file__).parent)
print(out.stdout.strip() or out.stderr.strip())
if out.returncode != 0 or "Posted:" not in out.stdout:
    sys.exit(1)

item["posted"] = {"date": date.today().isoformat(), "link": out.stdout.split("Posted:")[1].strip()}
QUEUE.write_text(json.dumps(items, indent=2, ensure_ascii=False) + "\n")
print(f"{len(pending) - 1} left in queue")
