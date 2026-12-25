<div align="center">
    <h1>CommitAI</h1>
    <p>Generate structured git commit messages with AI.</p>
    <p>
        <img src="https://img.shields.io/badge/Node.js-v21+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js v21+"/>
        <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6"/>
        <img src="https://img.shields.io/badge/Platform-Linux%20%7C%20Windows-555555?style=for-the-badge" alt="Platform: Linux | Windows"/>
    </p>
    <p>
        <img src="https://img.shields.io/github/actions/workflow/status/adwerygaming/commitai/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI Status"/>
        <img src="https://img.shields.io/badge/License-ISC-blue?style=for-the-badge" alt="License: ISC"/>
        <img src="https://img.shields.io/github/stars/adwerygaming/commitai?style=for-the-badge" alt="GitHub Stars"/>
    </p>
</div>

## How it works

```mermaid
flowchart TD
    Start(["Start"]) --> Parse["Read CALL_FROM & Parse CLI Args"]
    Parse --> HasDir{"CALL_FROM Set?"}
    HasDir -- No --> ErrDir["Throw Missing Directory Error"] --> End(["End"])
    HasDir -- Yes --> CheckRepo{"Valid Git Repo?"}
    CheckRepo -- No --> ErrRepo["Throw Not a Git Repo Error"] --> End
    CheckRepo -- Yes --> InitConfig["Init .commitai/commitAI.md & Log Project Info"]
    InitConfig --> FetchDiff["Fetch Git Changes (git diff HEAD + Untracked)"]
    FetchDiff --> HasDiff{"Changes Found?"}
    HasDiff -- No --> NoDiff["Log No Changes & Exit"] --> End
    HasDiff -- Yes --> Summarize["Load Context & Generate Message via AI"]
    Summarize --> HasMsg{"Valid AI Message?"}
    HasMsg -- No --> NoMsg["Log Nothing to Push & Exit"] --> End
    HasMsg -- Yes --> Preview["Display Generated Commit Message"]
    Preview --> CheckNoConfirm{"Flag --no-confirm or -nc?"}
    CheckNoConfirm -- Yes --> Push["Stage (git add .), Commit & Push"]
    CheckNoConfirm -- No --> Confirm{"User Confirms?"}
    Confirm -- No --> Cancel["Log Push Cancelled & Exit"] --> End
    Confirm -- Yes --> Push
    Push --> PushOK{"Push Succeeded?"}
    PushOK -- Yes --> LogOK["Log OK!"] --> End
    PushOK -- No --> LogFail["Log Push Canceled"] --> End
```

1. Run `wcm` in a git repository (with optional context).
2. CommitAI validates the repository and loads `.commitai/commitAI.md` if present (creating an empty file on first run).
3. It collects tracked changes (`git diff HEAD`, excluding lock files) and untracked files, summarizing in chunks if the diff is large.
4. The AI generates a commit title and structured body lines from the diff and context.
5. After confirmation (unless `--no-confirm` / `-nc` is passed), CommitAI runs `git add .`, `git commit`, and `git push`.

## Example Output

Generated from [commit `fee5ca6`](https://github.com/adwerygaming/commitai/commit/fee5ca6ee3a0f358bc809ee6e99108d5443ff5b7):

```text
Address several minor issues and improve code quality
- chore(env): remove unused DB_SSL configuration variables
- style(eslint): enforce consistent type imports with new rule
- refactor(typescript): use type-only imports for better clarity
- fix(git): correctly await isRepo() call in fetchGitChanges
- refactor(git): improve line count calculation for git changes
- fix(git): add try-catch block for robust push operation
- fix(cli): use success exit code for successful program termination
- fix(projects): improve project name extraction using path.basename
- docs(context): fix typos in CommitAI.md informational messages
- fix(scripts): ensure arguments are passed correctly in shell scripts
```

## Requirements

- Linux or Windows
- [Node.js](https://nodejs.org) v21+
- [Git](https://git-scm.com) available in `PATH`

## Installation

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/adwerygaming/commitai.git
   cd commitai
   npm install
   ```
2. Copy [`.env.example`](./.env.example) to `.env` and fill in the required variables.
3. Set up the `wcm` command for your OS:

   <details>
   <summary><b>Linux</b></summary>

   1. Make the script executable:
      ```bash
      chmod +x wcm.sh
      ```
   2. Update the `cd` path in [`wcm.sh`](./wcm.sh) to point to your cloned directory:
      ```bash
      cd /your/path/to/commitai || exit 1
      ```
   3. Add an alias to your shell config (`~/.bashrc`, `~/.zshrc`, etc.):
      ```bash
      alias wcm='/your/path/to/commitai/wcm.sh'
      ```
   4. Reload your shell config:
      ```bash
      source ~/.zshrc  # or ~/.bashrc
      ```
   </details>

   <details>
   <summary><b>Windows</b></summary>

   1. Update the `cd` path in [`wcm.bat`](./wcm.bat) to point to your cloned directory:
      ```bat
      cd /d "C:\Your\Path\To\commitai" || exit /b 1
      ```
   2. Add your `commitai` folder to the system `PATH` via Environment Variables, then open a new terminal.
   </details>

> [!NOTE]
> `wcm` stands for "Write Commit Message".

## Usage

Run `wcm` from any git repository:

```bash
# Generate commit message, confirm, commit, and push
wcm

# Pass optional one-line context to guide the AI
wcm "refactored auth module"

# Skip the confirmation prompt
wcm --no-confirm
wcm -nc "quick typo fix"
```

## Configuration

### Project Context

On first run, CommitAI creates `.commitai/commitAI.md` in the root of your repository. Add notes about your project, preferred tone, or important modules to give the AI extra context on every run. Add `.commitai/*` to your `.gitignore` if you want to keep it local.

### System Prompt

You can customize commit message formatting and tone in [`src/assets/gitCommitPrompt.txt`](./src/assets/gitCommitPrompt.txt).

> [!WARNING]
> Keep the JSON array output rules intact when editing the system prompt, or CommitAI will not be able to parse the response.

## Contributing

Issues and pull requests are welcome.
