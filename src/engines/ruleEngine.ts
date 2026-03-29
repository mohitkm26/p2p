export interface Condition {
  field: string;
  op: ">=" | "<=" | ">" | "<" | "==" | "!=";
  value: string | number;
}

export interface ConditionGroup {
  type: "AND" | "OR";
  conditions: (Condition | ConditionGroup)[];
}

export interface RuleAction {
  trigger: "ROUTE" | "ESCALATE_IF" | "BLOCK" | "PRIORITY_PAY" | "FLAG";
  role?: string;
  condition?: string;
  message?: string;
  priority?: number;
}

export interface Rule {
  id: string;
  name: string;
  version: number;
  status: "ACTIVE" | "DRAFT" | "DEPRECATED";
  priority: number;
  logic: "AND" | "OR";
  conditions: Condition[];
  conditionGroup?: ConditionGroup;
  actions: RuleAction[];
  createdBy: string;
  approvedBy: string | null;
  effectiveDate: string;
}

type Context = Record<string, unknown>;

export const RuleEngine = {
  evaluate(rule: Rule, context: Context) {
    const evalCondition = (cond: Condition): boolean => {
      const val = context[cond.field];
      switch (cond.op) {
        case ">=": return Number(val) >= Number(cond.value);
        case "<=": return Number(val) <= Number(cond.value);
        case ">":  return Number(val) >  Number(cond.value);
        case "<":  return Number(val) <  Number(cond.value);
        case "==": return String(val) === String(cond.value);
        case "!=": return String(val) !== String(cond.value);
        default:   return false;
      }
    };

    const matched =
      rule.logic === "AND"
        ? rule.conditions.every(c => evalCondition(c as Condition))
        : rule.conditions.some(c  => evalCondition(c as Condition));

    return { matched, rule, actions: matched ? rule.actions : [] };
  },

  runAll(rules: Rule[], context: Context) {
    const active = rules
      .filter(r => r.status === "ACTIVE")
      .sort((a, b) => (b.priority || 0) - (a.priority || 0));

    const results = active
      .map(r => this.evaluate(r, context))
      .filter(r => r.matched);

    const resolved: Record<string, RuleAction & { ruleId: string }> = {};
    results.forEach(r =>
      r.actions.forEach(a => {
        if (!resolved[a.trigger] || (r.rule.priority > (resolved[a.trigger].priority || 0)))
          resolved[a.trigger] = { ...a, ruleId: r.rule.id };
      })
    );

    return { matched: results, resolved: Object.values(resolved), context };
  },

  checkDuplicate(invoices: any[], newInv: any) {
    return invoices.find(
      i =>
        i.id !== newInv.id &&
        i.vendorId === newInv.vendorId &&
        Math.abs(i.amount - newInv.amount) < 1 &&
        i.date?.slice(0, 7) === newInv.date?.slice(0, 7) &&
        i.status !== "REJECTED"
    );
  },
};