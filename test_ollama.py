
import json
import urllib.request

url = "http://localhost:11434/api/generate"

data = {
    "model": "llama3.2:3b",
    "prompt": (
        "Create a short fictional synthetic job-seeker profile. "
        "The person is 22 years old, a Computer Science student, "
        "has entry-level experience, and wants to become a software developer. "
        "Return the profile in a few sentences."
    ),
    "stream": False
}

request = urllib.request.Request(
    url,
    data=json.dumps(data).encode("utf-8"),
    headers={"Content-Type": "application/json"},
    method="POST"
)

with urllib.request.urlopen(request, timeout=180) as response:
    result = json.loads(response.read().decode("utf-8"))

print("\n=== AI-Generated Synthetic Persona ===\n")
print(result["response"])
