# elqueff Scripts

Small Lua actions for REAPER. Both work with stock REAPER and require no extensions to run.

| Action | Behavior |
| --- | --- |
| Set time selection to selected items | Covers the earliest selected start through the latest selected end, including gaps across tracks. Keeps the current range if nothing is selected. |
| Reset selected track pans | Centers selected tracks. Dual pan returns to full left and right. Leaves the master and unselected tracks alone. |

## Install

For local use, extract the repository to a permanent folder. In **Actions → Show action list**, select **Main → New action → Load ReaScript** and choose either Lua file under **ReaScripts**.

Once the repository is public, paste this address in **Extensions → ReaPack → Import repositories**.

    https://raw.githubusercontent.com/elqueff/ReaScripts/main/index.xml

Open **Extensions → ReaPack → Browse packages**, search for **elqueff**, choose packages to install and click **Apply**.

## Test in the cloud

GitHub Actions runs [reaper-sandbox](https://github.com/thareeqroshan/reaper-sandbox) on pushes and pull requests. After tests pass on main, reapack-index reads the Git history and commits updated package versions. Allow GitHub Actions to write contents on main for that step.

To reproduce the tests on Linux x86-64 with Python 3.10+ and apt access, run from the repository root.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install git+https://github.com/thareeqroshan/reaper-sandbox.git@1589a62977a1fee06808bd95da183ba5f1d1a50c
reaper-sandbox setup --apt
reaper-sandbox doctor
reaper-sandbox test tests --env ROOT="$PWD"
```

Setup downloads REAPER from www.reaper.fm. Cockos evaluation and licensing terms apply. No REAPER binaries are distributed here.

## Add an action

Start with a Lua file in the closest category. Use the existing header format and a unique filename. Add coverage in tests/t_*.lua, run the suite and commit both files. For an update, keep the same path, increase @version and describe the change in @changelog.

## Orbit · browser sketch

[Composer guide and development plan](ORBIT.md). Open web/index.html in a modern browser or serve the web folder locally. This experiment runs independently of the ReaPack actions.
