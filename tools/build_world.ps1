# Bake the world data (js/data/*.js) in Docker: no local Python packages needed.
#   powershell -ExecutionPolicy Bypass -File tools/build_world.ps1
# Sources are downloaded once into data_src/ (git-ignored); the Python packages live in a Docker volume.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$cmd = 'test -x /venv/bin/python || python -m venv /venv; /venv/bin/pip install -q --disable-pip-version-check numpy scipy pillow pyshp shapely && /venv/bin/python -u tools/build_world.py'
docker run --rm -v "${root}:/work" -v sleeper-pyenv:/venv -w /work python:3.12-slim bash -c $cmd
exit $LASTEXITCODE
