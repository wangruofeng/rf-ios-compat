# rf-ios-compat

[简体中文](README.md) · **English** · [Skill instructions in Chinese](skills/rf-ios-compat/SKILL.md) · [MIT](LICENSE) · [v1.0.1](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

Replay the same touch interactions in WebKit and Chromium with Playwright. Capture screenshots and measurements to investigate oversized menus, unreachable links, and overlays that run off the screen in landscape.

**These checks use desktop mobile emulation.** Verify specific iOS versions, dynamic browser bars, safe areas, the software keyboard, and in-app WKWebView behavior on an actual device.

| Open menu · light | Scrolled to the last link · dark |
| --- | --- |
| ![Landscape menu with Overview at the top](docs/menu-open.png) | ![Settings visible after scrolling to the last item](docs/menu-scroll.png) |

These screenshots show the [demo page](examples/menu.html) in WebKit at 667 × 320 CSS pixels.

## Install

### 1. Ask your assistant (recommended)

Open your project in Codex or Claude Code and send this prompt. The assistant needs read access to this private GitHub repository.

> Install `rf-ios-compat` from https://github.com/wangruofeng/rf-ios-compat in this project only. Keep any existing copy intact. Check that you can read `SKILL.md` and show me how to invoke the skill.

To run the checks, also set up Playwright and the browsers in step 4.

### 2. Use the skills CLI

Run the [skills CLI](https://github.com/vercel-labs/skills) from your project root with Git, Node.js, npx and authorized Git credentials. List the skills, then choose one installation scope. Check for name conflicts before using `-y` to skip confirmation.

```sh
# List available skills
npx skills add wangruofeng/rf-ios-compat --list

# Current project, Codex
npx skills add wangruofeng/rf-ios-compat -a codex -y

# Global, Claude Code
npx skills add wangruofeng/rf-ios-compat -g -a claude-code -y
```

Use `-g` for all projects. Set `-a` to `codex` or `claude-code`. Start a new session and type `$rf-ios-compat` in Codex or `/rf-ios-compat` in Claude Code.

### 3. Install from source

If you already have a checkout, open its root directory.

```sh
git clone https://github.com/wangruofeng/rf-ios-compat.git
cd rf-ios-compat
```

On macOS or Linux, replace the path with an existing project root. The installer copies local files to `.agents/skills/rf-ios-compat/`. It stops on an existing destination or a symlinked parent directory.

```sh
sh install.sh "/path/to/project"
```

Alternatively, copy the entire [rf-ios-compat directory](skills/rf-ios-compat/) into the project's `.agents/skills/` or Claude Code's `.claude/skills/`. Start a new session. If a global copy exists, point your agent to the project-local `SKILL.md`. Compare and back up edits before replacing the folder. To uninstall, remove only that folder.

### 4. Set up the browsers

For a reproducible checkout, use Node.js 20+ and the lockfile at the repository root. The tests use Playwright 1.58.2.

```sh
npm ci --ignore-scripts
./node_modules/.bin/playwright install webkit chromium
```

For a separate target project, follow these steps. You need Node.js 20+, npm, and Playwright. The checker looks for Playwright in the working directory first, then in the user cache. If your project already has Playwright, run `./node_modules/.bin/playwright install webkit chromium` from that project. Otherwise install it in the cache.

```sh
npm install --prefix "$HOME/.cache/rf-ios-compat" --no-save playwright@1.58.2
"$HOME/.cache/rf-ios-compat/node_modules/.bin/playwright" install webkit chromium
```

## Run the example

For CLI use, skip the skill installation. Start both terminals at the root of this repository. The first terminal uses Python 3 to serve only the example directory on the loopback interface.

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory examples
```

In the second terminal, run the check. Press Ctrl+C in the first terminal when finished.

```sh
node skills/rf-ios-compat/scripts/check.mjs http://127.0.0.1:8765/menu.html \
  --tap .nav-toggle --target '#menu' --items a --count 6 \
  --max-height 200 --max-item-height 48 --close toggle \
  --theme both --out .reports
```

The checker opens the menu, measures six links, scrolls to the bottom, tests the last link for actionability without navigating, and taps the toggle again to close the menu. The demo measured 182 px tall with 44 px links. Adjust the selectors, item count, and height limits for your own page.

After project installation, run this from the target project root. For Claude Code use `.claude` in place of `.agents`. For a custom location set `RF_IOS_COMPAT_DIR` to the skill directory when following the skill instructions.

```sh
node .agents/skills/rf-ios-compat/scripts/check.mjs --help
```

## Prompts for Codex

> $rf-ios-compat Keep the code unchanged. Test the local menu in WebKit and Chromium at narrow and landscape sizes. Record the open height, last-link reachability, and screenshots after closing.

> $rf-ios-compat Retest WebKit only at 320 × 568 in dark mode. Compare results before and after the fix with identical flags. List anything that still needs an iPhone check.

## Read the results

> Reports can include the site origin, path, error messages, and screenshots. Use synthetic data. Outside this repository, omit `--out` for temporary storage or add your report folder to the target project’s .gitignore. Redact files before sharing.

- The example runs 12 combinations across two engines, three viewports, and two themes. Default viewports are 390 × 674, 320 × 568, and 667 × 320 at DPR 3. To isolate one combination, use `--engine webkit --size 320x568 --theme dark`.
- Each example run creates a directory under `.reports/`. Read `passed`, each row's `errors`, and `channel` in `report.json`. The checker tries system Chrome if the Chromium executable is missing.
- Compare the `before` and `after` screenshots. Inspect `scroll`, `closed`, or `error` captures when applicable. On a nonzero exit, check dependencies, URL, and selectors before diagnosing the layout.
- Test authorized pages only. Keep reports and screenshots local because they may include page content and paths. Run `node skills/rf-ios-compat/scripts/check.mjs --help` for all flags. CLI messages are in Chinese.

## License

The installer copies the MIT license into every installed skill. When copying manually, include the [license](LICENSE) with each folder.

[MIT License](LICENSE) · © 2026 wangruofeng
