#!/usr/bin/env python3
"""Refresh the profile data and rebuild the generated sections of README.md.

Everything comes from profile-contrib/profile.json (the editable data) and from
public APIs:

- Open source contributions: every public pull request authored by the profile
  owner in a repository owned by someone else (GitHub search), grouped by
  repository. Pull requests closed without merge are kept and listed apart,
  open ones note an approval. Names, logos, notes and order come from the "contributions" overrides of
  profile.json; a repository found for the first time gets its own name and a
  neutral mark. Written to profile-contrib/stats.json.
- Packages: every package of the vendor on Packagist, and the npm packages of the profile, with their description,
  repository and total downloads. Written to profile-contrib/packages.json.

If an API cannot be read, the last good data is kept and the README is still
rebuilt from it. The README sections are written between the markers
<!-- NAME:START --> and <!-- NAME:END --> (ORGS, STACK, PACKAGES, CONTRIBUTIONS).
"""

import datetime as dt
import json
import os
import re
import sys
import urllib.parse
import urllib.request

PROFILE = os.environ.get("CONTRIB_PROFILE", "profile-contrib/profile.json")
README = os.environ.get("CONTRIB_README", "README.md")
STATS = os.environ.get("CONTRIB_STATS", "profile-contrib/stats.json")
DOWNLOADS = os.environ.get("CONTRIB_DOWNLOADS", "profile-contrib/packages.json")


def load(path, default):
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError):
        return default


def save(path, data):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def get_json(url, github=False):
    request = urllib.request.Request(url, headers={"User-Agent": "profile-readme", "Accept": "application/vnd.github+json"})
    token = os.environ.get("GITHUB_TOKEN")
    if github and token:
        request.add_header("Authorization", "Bearer " + token)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


# ---------------------------------------------------------------- contributions


def search(query):
    items, page = [], 1
    while True:
        url = "https://api.github.com/search/issues?" + urllib.parse.urlencode(
            {"q": query, "per_page": 100, "page": page, "sort": "created", "order": "desc"}
        )
        data = get_json(url, github=True)
        items += data["items"]
        if len(items) >= min(data["total_count"], 1000) or not data["items"]:
            return items
        page += 1


def releases_of(repo, cache={}):
    """Published releases of a repository, oldest first: [(tag, date)]. Empty when it has none."""
    if repo not in cache:
        try:
            data = get_json(f"https://api.github.com/repos/{repo}/releases?per_page=100", github=True)
            cache[repo] = sorted(((r["tag_name"], r["published_at"][:10]) for r in data if r.get("published_at") and not r.get("draft") and not r.get("prerelease")), key=lambda r: r[1])
        except Exception as error:
            print(f"{repo}: releases not read ({error})", file=sys.stderr)
            cache[repo] = []
    return cache[repo]


def shipped_in(repo, number, merged, milestone=None):
    """First release that contains a merged pull request: the oldest release after the merge whose tag holds the merge commit."""
    try:
        sha = get_json(f"https://api.github.com/repos/{repo}/pulls/{number}", github=True).get("merge_commit_sha")
    except Exception:
        return None
    if not sha:
        return None
    stable = [r for r in releases_of(repo) if r[1] >= merged and not re.search(r"(alpha|beta|rc)", r[0], re.I)]
    # a fix merged into a maintained branch ships in that branch first (7.4.x before 8.0)
    branch = [r for r in stable if milestone and re.sub(r"^v", "", r[0]).startswith(f"{milestone}.")]
    for tag, date in (branch or stable)[:8]:
        try:
            status = get_json(f"https://api.github.com/repos/{repo}/compare/{urllib.parse.quote(tag)}...{sha}", github=True)["status"]
        except Exception:
            continue
        if status in ("behind", "identical"):
            return tag
    return None


def contributions(profile, previous=None):
    """The contributed projects, from the GitHub search. Raises on API errors."""
    # releases already found stay: a merged pull request does not move to another release
    known = {(p["repo"], x["number"]): x.get("release") for p in (previous or {}).get("projects", []) for x in p.get("prs", []) if x.get("release")}
    login = profile.get("login", "BenMacha")
    config = profile.get("contributions", {})
    overrides = config.get("overrides", {})
    owners = {o.lower() for o in config.get("exclude_owners", [login])}
    skip = {r.lower() for r in config.get("exclude_repos", [])}
    repos = {}
    for item in search(f"is:pr is:public author:{login} -user:{login}"):
        repo = item["repository_url"].split("/repos/", 1)[1]
        if repo.split("/")[0].lower() in owners or repo.lower() in skip:
            continue
        merged = bool(item.get("pull_request", {}).get("merged_at"))
        state = "merged" if merged else ("open" if item["state"] == "open" else "closed")
        pr = {"number": item["number"], "title": item["title"], "url": item["html_url"], "state": state, "created": item["created_at"][:10]}
        if state == "open":
            # approved: the latest decisive review is an approval, the merge is pending
            reviews = get_json(f"https://api.github.com/repos/{repo}/pulls/{item['number']}/reviews?per_page=100", github=True)
            decisive = [r["state"] for r in reviews if r["state"] in ("APPROVED", "CHANGES_REQUESTED")]
            pr["approved"] = bool(decisive) and decisive[-1] == "APPROVED"
        if state == "closed":
            pr["closed"] = (item.get("closed_at") or "")[:10]
        if state == "merged":
            pr["merged"] = item["pull_request"]["merged_at"][:10]
        if item.get("milestone"):
            pr["milestone"] = item["milestone"]["title"]
        if state == "merged":
            pr["release"] = known.get((repo, item["number"])) or shipped_in(repo, item["number"], pr["merged"], pr.get("milestone"))
        repos.setdefault(repo, []).append(pr)
    order = {name.lower(): i for i, name in enumerate(config.get("order", []))}
    projects = []
    for repo, prs in repos.items():
        # closed without merge stay listed: rejections are part of the history
        extra = overrides.get(repo, {})
        if not prs and not extra.get("notes"):
            continue
        prs.sort(key=lambda p: p["number"], reverse=True)
        projects.append(
            {
                "repo": repo,
                "name": extra.get("name", repo.split("/")[1]),
                "logo": extra.get("logo", "repo"),
                "suffix": extra.get("suffix", ""),
                "notes": extra.get("notes", []),
                "merged": sum(p["state"] == "merged" for p in prs),
                "review": sum(p["state"] == "open" for p in prs),
                "approved": sum(bool(p.get("approved")) for p in prs),
                "closed": sum(p["state"] == "closed" for p in prs),
                "prs": prs,
            }
        )
    projects.sort(key=lambda p: (order.get(p["repo"].lower(), len(order)), -p["merged"], -(p["merged"] + p["review"]), p["name"].lower()))
    return {
        "merged": sum(p["merged"] for p in projects),
        "review": sum(p["review"] for p in projects),
        "approved": sum(p["approved"] for p in projects),
        "closed": sum(p["closed"] for p in projects),
        "projects": projects,
    }


def label(title):
    """Turn "[Form] Fix x" or "fix(doctrine): fix x" into ("Form", "Fix x")."""
    match = re.match(r"^\[([^\]]+)\]\s*(.+)$", title)
    if match:
        return match.group(1), match.group(2)
    match = re.match(r"^(?:feat|fix|chore|docs|refactor|test|ci|perf|build|style)(?:\(([^)]+)\))?!?:\s*(.+)$", title)
    if match:
        return match.group(1), match.group(2)
    match = re.match(r"^([\w/-]+):\s*(.+)$", title)
    if match:
        return match.group(1), match.group(2)
    return None, title


def line(pr):
    scope, text = label(pr["title"])
    prefix = f"**{scope}**: " if scope else ""
    tag = " *(approved, merge pending)*" if pr.get("approved") else ""
    if pr["state"] == "merged":
        version = f", in [{pr['release']}](https://github.com/{pr['url'].split('/')[3]}/{pr['url'].split('/')[4]}/releases/tag/{pr['release']})" if pr.get("release") else (f", for {pr['milestone']}" if pr.get("milestone") else "")
        when = f" · merged {pr.get('merged', '')}{version}" if pr.get("merged") else ""
    elif pr["state"] == "closed":
        when = f" · closed {pr['closed']}" if pr.get("closed") else ""
    else:
        when = f" · opened {pr['created']}" + (f", for {pr['milestone']}" if pr.get("milestone") else "")
    return f"- [#{pr['number']}]({pr['url']}) {prefix}{text}{tag}{when}"


def contributions_section(stats):
    out = [
        "![Open source pull request line: pull requests reviewed, merged or under review](profile-contrib/pr-machine.svg)",
        "",
        "![Open source card index: one drawer per contributed project, one card per pull request, green tab merged, red tab under review](profile-contrib/pr-cabinet.svg)",
        "",
        f"{stats.get('merged', 0)} merged, {stats.get('review', 0)} under review ({stats.get('approved', 0)} approved) and {stats.get('closed', 0)} closed without merge, updated hourly. "
        "Rejected pull requests stay listed: the reviews they got are part of the work.",
        "",
    ]
    for p in stats.get("projects", []):
        merged = [x for x in p["prs"] if x["state"] == "merged"]
        review = sorted((x for x in p["prs"] if x["state"] == "open"), key=lambda x: not x.get("approved"))
        closed = [x for x in p["prs"] if x["state"] == "closed"]
        out += [f"### [{p['name']}](https://github.com/{p['repo']}){p.get('suffix', '')}", ""]
        if p.get("notes"):
            out += [f"- {note}" for note in p["notes"]] + [""]
        if merged:
            out += [f"Merged ({len(merged)}):", ""] + [line(x) for x in merged] + [""]
        if review:
            out += [f"Under review ({len(review)}):", ""] + [line(x) for x in review] + [""]
        if closed:
            out += [f"Closed without merge ({len(closed)}):", ""] + [line(x) for x in closed] + [""]
    return "\n".join(out).rstrip() + "\n"


# ---------------------------------------------------------------- packages


def packages(profile, previous):
    """Every package of the vendor on Packagist. A package that cannot be read keeps its last data."""
    config = profile.get("packages", {})
    vendor = config.get("vendor", "benmacha")
    skip = set(config.get("exclude", []))
    last = {p["name"]: p for p in previous}
    try:
        names = get_json(f"https://packagist.org/packages/list.json?vendor={urllib.parse.quote(vendor)}")["packageNames"]
    except Exception as error:  # network, HTTP or format error: keep the last list
        print(f"packages: list not updated ({error})", file=sys.stderr)
        names = list(last)
    out = []
    for name in names:
        if name in skip:
            continue
        entry = dict(last.get(name, {"name": name, "downloads": 0, "description": "", "repository": f"https://packagist.org/packages/{name}"}))
        try:
            data = get_json(f"https://packagist.org/packages/{name}.json")["package"]
            entry.update(
                {
                    "downloads": int(data["downloads"]["total"]),
                    "description": (data.get("description") or "").strip(),
                    "repository": data.get("repository") or entry["repository"],
                }
            )
        except Exception as error:
            print(f"{name}: not updated ({error})", file=sys.stderr)
        entry["what"] = config.get("overrides", {}).get(name, {}).get("what") or short(entry["description"]) or name.split("/")[1]
        out.append(entry)
    for name in config.get("npm", []):
        out.append(npm_package(name, last, config))
    order = {name: i for i, name in enumerate(config.get("overrides", {}))}
    out.sort(key=lambda p: (order.get(p["name"], len(order)), p["name"]))
    return out


def npm_package(name, last, config):
    """A package on npm: its description, repository and downloads since the first publication."""
    entry = dict(last.get(name, {"name": name, "downloads": 0, "description": "", "repository": f"https://www.npmjs.com/package/{name}"}))
    entry["registry"] = "npm"
    try:
        meta = get_json(f"https://registry.npmjs.org/{name}")
        repository = (meta.get("repository") or {}).get("url", "").removeprefix("git+").removesuffix(".git")
        entry.update({"description": (meta.get("description") or "").strip(), "repository": repository or entry["repository"]})
        start = (meta.get("time") or {}).get("created", "")[:10] or "2026-01-01"
        try:  # the counts of a new package appear a day after its first publication
            days = get_json(f"https://api.npmjs.org/downloads/range/{start}:{dt.date.today().isoformat()}/{name}")["downloads"]
            entry["downloads"] = sum(int(day["downloads"]) for day in days)
        except Exception as error:
            print(f"{name}: downloads not updated ({error})", file=sys.stderr)
    except Exception as error:
        print(f"{name}: not updated ({error})", file=sys.stderr)
    entry["what"] = config.get("overrides", {}).get(name, {}).get("what") or short(entry["description"]) or name
    return entry


def short(text, size=30):
    text = re.split(r"[:.;(]", text or "")[0].strip()
    return text if len(text) <= size else text[: size - 1].rstrip() + "…"


def previous_packages():
    data = load(DOWNLOADS, [])
    if isinstance(data, dict) and "packages" in data:
        return data["packages"]
    if isinstance(data, dict):  # older format: {"vendor/name": downloads}
        return [{"name": k, "downloads": v, "description": "", "repository": f"https://packagist.org/packages/{k}"} for k, v in data.items()]
    return []


def packages_section(profile, items):
    vendor = profile.get("packages", {}).get("vendor", "benmacha")
    alt = "; ".join(f"{p['name']}, {(p['description'] or p['what']).rstrip('.')}" for p in items)
    links = " · ".join(f"[{p['name'].split('/')[-1]}]({p['repository'].removesuffix('.git')})" for p in items)
    npm = " · ".join(f"[{p['name']} on npm](https://www.npmjs.com/package/{p['name']})" for p in items if p.get("registry") == "npm")
    out = [f"![Packages on Packagist and npm: {alt}](profile-contrib/packages.svg)", "", f"{links} · [all on Packagist](https://packagist.org/packages/{vendor}/)" + (f" · {npm}" if npm else "")]
    also = profile.get("packages", {}).get("also")
    if also:
        out += ["", also]
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------- organizations and stack


# What each kind of lot around the plaza of orgs.svg looks like, for the alt text.
LOTS = {
    "restaurant": "a restaurant",
    "agency": "a real estate agency",
    "workshop": "a workshop",
    "studio": "a studio with a chart in its window",
    "apartments": "an apartment building with one window per open source pull request",
    "garden": "a garden with one plant per technology of the stack",
}


def orgs_section(profile):
    orgs = profile.get("organizations", [])

    def lot(o):
        links = ", ".join(l["label"] for l in o.get("links", []))
        return f"{o['name']}, {LOTS.get(o.get('building'), 'a building')} ({o['what'].lower()}{', ' + links if links else ''})"

    alt = "; ".join(lot(o) for o in orgs)
    links = " — ".join(" · ".join(f"[{l['label'] if i else o['name']}]({l['url']})" for i, l in enumerate(o.get("links", []))) for o in orgs if o.get("links"))
    return f"![Organizations and projects, {len(orgs)} lots around a round plaza with a ring road: {alt}](profile-contrib/orgs.svg)\n\n{links}\n"


def stack_section(profile):
    groups = [g for shelf in profile.get("stack", {}).get("shelves", []) for g in shelf]
    alt = " ".join(f"{g['label']}: {', '.join(item[0] for item in g['items'])}." for g in groups)
    return f"![Tech stack. {alt}](profile-contrib/stack.svg)\n"


# ---------------------------------------------------------------- README


def replace(readme, name, body):
    start, end = f"<!-- {name}:START -->", f"<!-- {name}:END -->"
    if start not in readme or end not in readme:
        print(f"{README}: missing {start} / {end} markers, section left as is", file=sys.stderr)
        return readme
    before, rest = readme.split(start, 1)
    _, after = rest.split(end, 1)
    return f"{before}{start}\n{body}{end}{after}"


def main():
    profile = load(PROFILE, {})
    try:
        stats = contributions(profile, load(STATS, {}))
        save(STATS, stats)
    except Exception as error:  # network, HTTP or API error: keep the last data
        print(f"{STATS}: not updated ({error})", file=sys.stderr)
        stats = load(STATS, {"merged": 0, "review": 0, "projects": []})
    items = packages(profile, previous_packages())
    save(DOWNLOADS, {"vendor": profile.get("packages", {}).get("vendor", "benmacha"), "packages": items})

    with open(README, encoding="utf-8") as handle:
        readme = handle.read()
    updated = readme
    updated = replace(updated, "ORGS", orgs_section(profile))
    updated = replace(updated, "STACK", stack_section(profile))
    updated = replace(updated, "PACKAGES", packages_section(profile, items))
    if stats.get("projects") and all("prs" in p for p in stats["projects"]):
        updated = replace(updated, "CONTRIBUTIONS", contributions_section(stats))
    if updated != readme:
        with open(README, "w", encoding="utf-8") as handle:
            handle.write(updated)
        print("README.md updated")
    else:
        print("README.md unchanged")


if __name__ == "__main__":
    main()
