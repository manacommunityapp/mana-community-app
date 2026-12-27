"""Collects the ten portal builds named in release-manifest.json out of their images.

Usage: python collect-builds.py <bundle-directory>

Stops, listing every problem at once, if a hostname does not point at the development server or an
image cannot be read.
"""
import json
import pathlib
import re
import socket
import subprocess
import sys

PORTALS = {  # portal: (image, hostname)
    "resident": ("mana-resident-app", "resident"),
    "community-admin": ("mana-community-admin", "community-admin"),
    "vendor": ("mana-vendor-portal", "vendor"),
    "sports": ("mana-sports-portal", "sports"),
    "healthcare": ("mana-healthcare-portal", "health"),
    "service-provider": ("mana-service-provider-portal", "partners"),
    "operations": ("mana-operations-app", "ops"),
    "super-admin": ("mana-super-admin", "platform"),
    "workforce": ("mana-workforce-portal", "workforce"),
    "education": ("mana-education-portal", "education"),
}
DEV_HOST = "dev.manacommunityhub.com"


def address(name):
    try:
        return socket.gethostbyname(name)
    except OSError:
        return None


def docker(*args):
    return subprocess.run(["docker", *args], capture_output=True, text=True)


def main(bundle):
    tags = json.loads(pathlib.Path(__file__).with_name("release-manifest.json").read_text(encoding="utf-8"))
    if set(tags) != set(PORTALS) or not all(
            isinstance(tag, str) and re.fullmatch(r"develop|[a-f0-9]{40}", tag) for tag in tags.values()):
        raise SystemExit("release-manifest.json needs exactly the ten portals, each develop or a full commit SHA.")

    server = address(DEV_HOST)
    problems = [f"DNS: {name}.{DEV_HOST} should point to {server}, but gives {address(f'{name}.{DEV_HOST}')}."
                for _, name in PORTALS.values() if address(f"{name}.{DEV_HOST}") != server]

    for portal, (image, _) in PORTALS.items():
        reference = f"ghcr.io/manacommunityapp/{image}:{tags[portal]}"
        if docker("pull", "--quiet", reference).returncode:
            problems.append(f"Image: cannot read {reference}. Give mana-community-app read access to that package.")
            continue
        site = pathlib.Path(bundle, "sites", portal)
        site.mkdir(parents=True)
        container = docker("create", reference).stdout.strip()
        subprocess.run(["docker", "cp", f"{container}:/usr/share/nginx/html/.", str(site)], check=True)
        docker("rm", container)
        version = json.loads((site / "version.json").read_text(encoding="utf-8"))
        if version.get("portal") != portal:
            problems.append(f"Image: {reference} holds the {version.get('portal')} portal.")
        print(f"{portal}: {version.get('commit')}")

    if problems:
        raise SystemExit("\n".join(["Nothing was deployed.", *problems]))


if __name__ == "__main__":
    main(sys.argv[1])
