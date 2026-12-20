import type { Provider } from "./config";

// An error answer from boat or instabox. Never carries a token or a body.
export class ProviderError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
    public provider: Provider = "boat",
    public retryable = false,
  ) {
    super(message);
  }
}

export class NotSignedIn extends Error {
  constructor(public provider?: Provider) {
    super("not signed in");
  }
}
