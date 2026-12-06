import { describe, expect, it } from "vitest";
import { hashContract } from "@/lib/contracts";

const base = {
  title: "Statement of Work",
  providerName: "Studio",
  clientName: "Ada",
  clientCompany: "Acme",
  sections: [{ heading: "1. Scope", body: "We build the thing." }],
};

describe("hashContract", () => {
  it("is stable and changes with any clause edit", () => {
    expect(hashContract(base)).toBe(hashContract({ ...base, sections: [{ ...base.sections[0] }] }));
    expect(hashContract({ ...base, sections: [{ heading: "1. Scope", body: "We build two things." }] })).not.toBe(
      hashContract(base)
    );
    expect(hashContract({ ...base, clientCompany: "Other" })).not.toBe(hashContract(base));
  });
});
