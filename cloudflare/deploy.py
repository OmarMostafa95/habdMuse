#!/usr/bin/env python3
"""Deploy worker.js to Cloudflare as Worker 'nile-roast' via the connector CLI."""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent
code_src = (ROOT / "worker.js").read_text(encoding="utf-8")

js = """async () => {
  const code = %s;
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify({ main_module: "worker.js", bindings: [{ type: "kv_namespace", name: "STORE", namespace_id: "af987733a35d43579aa7d77d9250454b" }] })], { type: "application/json" }));
  form.append("worker.js", new Blob([code], { type: "application/javascript+module" }), "worker.js");
  return cloudflare.request({ method: "PUT", path: `/accounts/${accountId}/workers/scripts/nile-roast`, body: form });
}""" % json.dumps(code_src)

args = {"code": js}
r = subprocess.run(["/opt/hatch/bin/cloudflare", "execute", "--arguments-json", json.dumps(args)],
                   capture_output=True, text=True)
print(r.stdout)
print(r.stderr, file=sys.stderr)
sys.exit(r.returncode)
