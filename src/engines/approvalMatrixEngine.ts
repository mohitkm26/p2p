export interface ApprovalChain {
  ruleId: string;
  chain: string[];
  currentStep: number;
  totalSteps: number;
}

export interface SoDRule {
  role1: string;
  role2: string;
  blocked: boolean;
  reason: string;
}

export const ApprovalMatrixEngine = {
  MATRIX: [
    { id:"AM1", costCenter:"*", expenseType:"*",           category:"*",      amtMin:0,       amtMax:50000,    chain:["SUBMITTER","TEAM_LEAD"] },
    { id:"AM2", costCenter:"*", expenseType:"*",           category:"*",      amtMin:50001,   amtMax:500000,   chain:["SUBMITTER","DEPT_HEAD","FINANCE_CONTROLLER"] },
    { id:"AM3", costCenter:"*", expenseType:"CapEx",       category:"Goods",  amtMin:0,       amtMax:9999999,  chain:["SUBMITTER","DEPT_HEAD","CFO"] },
    { id:"AM4", costCenter:"*", expenseType:"*",           category:"*",      amtMin:500001,  amtMax:5000000,  chain:["SUBMITTER","DEPT_HEAD","FINANCE_CONTROLLER","CFO"] },
    { id:"AM5", costCenter:"*", expenseType:"*",           category:"*",      amtMin:5000001, amtMax:99999999, chain:["SUBMITTER","DEPT_HEAD","CFO","CEO"] },
    { id:"AM6", costCenter:"*", expenseType:"Professional",category:"Service",amtMin:0,       amtMax:9999999,  chain:["SUBMITTER","DEPT_HEAD","LEGAL","CFO"] },
  ],

  SOD_RULES: [
    { role1:"SUBMITTER",  role2:"APPROVER",     blocked:true, reason:"Cannot submit and approve the same document" },
    { role1:"APPROVER",   role2:"PAYMENT_USER", blocked:true, reason:"Cannot approve invoice and execute payment" },
    { role1:"SUBMITTER",  role2:"PAYMENT_USER", blocked:true, reason:"Cannot submit invoice and pay it" },
  ] as SoDRule[],

  getChain(
    amount: number,
    expenseType: string,
    category: string,
    costCenter: string,
    _submitterRole: string
  ): ApprovalChain {
    const matches = this.MATRIX
      .filter(m =>
        (m.expenseType === "*" || m.expenseType === expenseType) &&
        (m.category    === "*" || m.category    === category) &&
        (m.costCenter  === "*" || m.costCenter  === costCenter) &&
        amount >= m.amtMin && amount <= m.amtMax
      )
      .sort((a, b) => b.amtMin - a.amtMin);

    const best = matches[0] || this.MATRIX[0];
    return {
      ruleId: best.id,
      chain: best.chain,
      currentStep: 0,
      totalSteps: best.chain.length,
    };
  },

  checkSoD(userRole: string, action: string): SoDRule | undefined {
    return this.SOD_RULES.find(
      r =>
        (r.role1 === userRole && r.role2 === action) ||
        (r.role2 === userRole && r.role1 === action)
    );
  },

  getNextApprover(
    chain: string[],
    completedApprovers: string[]
  ): string | undefined {
    return chain.find(role => !completedApprovers.includes(role));
  },
};