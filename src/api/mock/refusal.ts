/**
 * How the mock backend says no: a refusal carries an error kind and the
 * words for a person. The server turns it into a failed response with the
 * matching status code, as a real backend would.
 */
import type { ApiErrorKind } from "../errors";

/** A refusal: an error kind and a plain-English message. */
export class MockRefusal extends Error {
  readonly kind: ApiErrorKind;

  constructor(kind: ApiErrorKind, message: string) {
    super(message);
    this.name = "MockRefusal";
    this.kind = kind;
  }
}

/** Stops the request with a refusal. */
export function refuse(kind: ApiErrorKind, message: string): never {
  throw new MockRefusal(kind, message);
}
