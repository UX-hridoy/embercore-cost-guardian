import { z } from "zod";

/**
 * Small building blocks shared by every schema in this folder.
 *
 * Every time in the data contract is an ISO date-time in UTC
 * ("2025-11-24T08:04:00Z"); every amount of money is a plain number of US
 * dollars (8240, 214.88). Formatting for people happens later, in
 * `src/features/shared/format.ts`, never here.
 */

/** A moment in time, ISO 8601 in UTC: "2025-11-24T08:04:00Z". */
export const isoDateTime = z.iso.datetime();

/** A calendar day, ISO 8601: "2025-11-24". */
export const isoDate = z.iso.date();

/** An amount of US dollars. Never negative in this product. */
export const usd = z.number().nonnegative();

/** A share from 0 to 100. */
export const percent = z.number().min(0).max(100);

/** An id such as `inst_7f3a` or `clu_02`. Plain text, never empty. */
export const id = z.string().min(1).max(64);

/** An email address, used for owners and approvers. */
export const email = z.email();
