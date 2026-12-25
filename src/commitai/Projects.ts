import fs from "node:fs";
import path from "node:path";
import Tags from "../utils/Tags.js";

export interface ProjectInfo {
    name: string;
    projectPath: string;
}

export class Projects {
    private readonly directoryPath: string;

    constructor(directoryPath: string) {
        this.directoryPath = directoryPath;
    }

    getName(): string {
        return path.basename(this.directoryPath) || "unknown";
    }

    getInfo(): ProjectInfo {
        return {
            name: this.getName(),
            projectPath: this.directoryPath
        };
    }

    getContext(): string | null {
        const commitAIDirPath = path.join(this.directoryPath, ".commitai");
        const contextFilePath = path.join(commitAIDirPath, "commitAI.md");

        if (!fs.existsSync(contextFilePath)) {
            console.log(`[${Tags.Info}] This project doesn't have a commitAI.md file.`);
            console.log(`[${Tags.Info}] You can make the commit messages better by specifying context in .commitai/commitAI.md.`);
            return null;
        }

        const content = fs.readFileSync(contextFilePath, "utf-8");

        if (content.trim().length === 0) {
            console.log(`[${Tags.Info}] .commitai/commitAI.md is empty.`);
            console.log(`[${Tags.Info}] You can make the commit messages better by specifying context in .commitai/commitAI.md.`);
            return null;
        }

        console.log(`[${Tags.CommitAI}] Loaded ${this.getName()} commitAI.md`);
        return content;
    }
}
