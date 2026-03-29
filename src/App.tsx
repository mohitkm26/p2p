import React, { useState } from "react";
import { ApprovalMatrixEngine } from "./engines/approvalMatrixEngine";
import { RuleEngine } from "./engines/ruleEngine";
import { LedgerEngine } from "./engines/ledgerEngine";
import { SettlementEngine } from "./engines/settlementEngine";
import { MailerEngine } from "./engines/mailerEngine";
import { FXEngine } from "./engines/fxEngine";

export default function App() {
  const [log, setLog] = useState<any[]>([]);

  const runTest = () => {
    const approval = ApprovalMatrixEngine.getChain(
      120000,
      "General",
      "Service",
      "CC1",
      "SUBMITTER"
    );

    const rule = RuleEngine.runAll(
      [
        {
          id: "R1",
          name: "High Value",
          version: 1,
          status: "ACTIVE",
          priority: 1,
          logic: "AND",
          conditions: [{ field: "amount", op: ">=", value: 100000 }],
          actions: [{ trigger: "FLAG", message: "High value transaction" }],
          createdBy: "system",
          approvedBy: null,
          effectiveDate: new Date().toISOString(),
        },
      ],
      { amount: 120000 }
    );

    const ledger = LedgerEngine.postEntry(
      { entries: [] },
      {
        type: "INVOICE",
        vendorId: "V1",
        amount: 10000,
        currency: "INR",
        ref: "INV1",
        description: "Test Invoice",
      }
    );

    const settlement = SettlementEngine.settle(
      { id: "INV1", vendorId: "V1", net: 10000 },
      [],
      []
    );

    const mail = MailerEngine.trigger("INVOICE_APPROVED", {
      invoiceId: "INV1",
    });

    const fx = FXEngine.convert(100, "USD", "INR");

    setLog([
      { approval },
      { rule },
      { ledger },
      { settlement },
      { mail },
      { fx },
    ]);
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>ControlAP System Test</h1>

      <button onClick={runTest} style={{ padding: 10, marginBottom: 20 }}>
        Run Test
      </button>

      <pre>{JSON.stringify(log, null, 2)}</pre>
    </div>
  );
}