import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, putMock, getBlobMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  putMock: vi.fn(),
  getBlobMock: vi.fn(),
}));

vi.mock("../common/apiClient", () => ({
  apiClient: { get: getMock, put: putMock, getBlob: getBlobMock, post: vi.fn(), patch: vi.fn() },
}));

import { hrmService } from "./hrmService";
import { financialYearOf, summariseBankAdvice, validateStatutoryUpdate } from "../../utils/payrollFiles";

describe("hrmService statutory payroll routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getMock.mockResolvedValue({});
    putMock.mockResolvedValue({});
    getBlobMock.mockResolvedValue(new Blob(["x"]));
  });

  it("downloads payslip PDFs and bank advice as blobs", async () => {
    await hrmService.downloadPayslipPdf(12, 900);
    expect(getBlobMock).toHaveBeenCalledWith("/api/v1/hr/payroll/payslips/900/pdf?orgId=12");
    await hrmService.downloadBankAdvice(12, 55);
    expect(getBlobMock).toHaveBeenCalledWith("/api/v1/hr/payroll/organizations/12/runs/55/bank-advice");
  });

  it("reads and writes statutory profiles, declarations and settings on the payroll routes", async () => {
    await hrmService.getStatutoryProfile(12, 44);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/payroll/organizations/12/employees/44/statutory-profile");
    await hrmService.updateStatutoryProfile(12, 44, { bankIfsc: "HDFC0001234" });
    expect(putMock).toHaveBeenCalledWith("/api/v1/hr/payroll/organizations/12/employees/44/statutory-profile", { bankIfsc: "HDFC0001234" });

    await hrmService.getMyTaxDeclaration(12, "2026-27");
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/payroll/my-tax-declaration?orgId=12&financialYear=2026-27");
    await hrmService.saveMyTaxDeclaration(12, { taxRegime: "OLD", section80c: 150000 });
    expect(putMock).toHaveBeenCalledWith("/api/v1/hr/payroll/my-tax-declaration?orgId=12", { taxRegime: "OLD", section80c: 150000 });

    await hrmService.getPayrollSettings(12);
    expect(getMock).toHaveBeenCalledWith("/api/v1/hr/payroll/organizations/12/settings");
    await hrmService.updatePayrollSettings(12, { payrollStateCode: "TG", pfRestrictToWageCeiling: true });
    expect(putMock).toHaveBeenCalledWith("/api/v1/hr/payroll/organizations/12/settings", { payrollStateCode: "TG", pfRestrictToWageCeiling: true });
  });
});

describe("payroll file helpers", () => {
  it("counts ready and missing rows in a bank advice CSV", () => {
    const csv = [
      "Sr No,Employee Code,Employee Name,Beneficiary Name,Account Number,IFSC,Amount,Narration,Status",
      '1,"E1","A","A","0012","HDFC0001234",25000.50,"Salary December 2026",READY',
      '2,"E2","B","B","","",18000.00,"Salary December 2026",MISSING_BANK_DETAILS',
      "",
    ].join("\n");
    expect(summariseBankAdvice(csv)).toEqual({ ready: 1, missing: 1 });
    expect(summariseBankAdvice("header only\n")).toEqual({ ready: 0, missing: 0 });
  });

  it("labels financial years from April", () => {
    expect(financialYearOf(new Date(2026, 11, 23))).toBe("2026-27");
    expect(financialYearOf(new Date(2027, 1, 10))).toBe("2026-27");
    expect(financialYearOf(new Date(2026, 3, 1))).toBe("2026-27");
    expect(financialYearOf(new Date(2026, 2, 31))).toBe("2025-26");
  });

  it("validates statutory numbers before they are sent", () => {
    expect(validateStatutoryUpdate({ panNumber: "abcde1234f", bankIfsc: "hdfc0001234", bankAccountNumber: "0012 3456 7890" })).toBeNull();
    expect(validateStatutoryUpdate({ panNumber: "ABC123" })).toMatch(/PAN/);
    expect(validateStatutoryUpdate({ bankIfsc: "HDFC1234567" })).toMatch(/IFSC/);
    expect(validateStatutoryUpdate({ bankAccountNumber: "12ab" })).toMatch(/Account/);
    expect(validateStatutoryUpdate({ uanNumber: "123" })).toMatch(/UAN/);
    expect(validateStatutoryUpdate({ esicNumber: "12345678901" })).toMatch(/ESIC/);
    expect(validateStatutoryUpdate({ uanNumber: "", esicNumber: "" })).toBeNull();
  });
});
