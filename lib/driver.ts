import type { Provider } from "./config";
import type { RepoSpec } from "./repo";

// What the launch routes need from a sandbox provider. boat and instabox
// each implement it in lib/boat.ts and lib/instabox.ts.

export type BoxPhase =
  | "starting" // being created or booting
  | "ready" // running, accepts commands
  | "paused" // paused when idle; the next command wakes it
  | "stopped" // stopped or archived; files kept
  | "failed"
  | "gone"; // deleted

export type Box = { phase: BoxPhase; state: string; error?: string | null; stopsAt?: string | null };

export type CommandResult = { exitCode: number | null; stdout: string; stderr: string; timedOut: boolean };

export type CreateInput = { repo: RepoSpec; size: string; launchId: string };

export interface Driver {
  provider: Provider;
  sizes: readonly string[]; // first is the default
  create(token: string, input: CreateInput): Promise<{ sandboxId: string; size: string }>;
  get(token: string, id: string): Promise<Box>;
  // Installs the launcher and starts it in the background. Returns extra
  // launch fields to keep (instabox: the port domain).
  start(token: string, id: string, repo: RepoSpec): Promise<{ hostSuffix?: string }>;
  exec(token: string, id: string, command: string, timeoutSeconds: number): Promise<CommandResult>;
  host(token: string, id: string, port: number, localOnly: boolean): Promise<string>;
  remove(token: string, id: string): Promise<void>;
  // The sandbox is not ready for commands yet: wait and try again.
  notReady(e: unknown): boolean;
}
