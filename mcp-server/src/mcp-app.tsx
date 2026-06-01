import { useApp } from "@modelcontextprotocol/ext-apps/react";
import {
  Badge,
  Body1,
  Body1Strong,
  Caption1,
  Card,
  CardHeader,
  FluentProvider,
  Subtitle1,
  Subtitle2,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Title2,
  Tooltip,
  makeStyles,
  tokens,
  webDarkTheme,
  webLightTheme,
} from "@fluentui/react-components";
import {
  VehicleCarRegular,
  ClipboardBulletListRegular,
  WrenchRegular,
  AlertRegular,
  CheckmarkCircleRegular,
  ClockRegular,
  DismissCircleRegular,
} from "@fluentui/react-icons";
import type { McpUiHostContext } from "@modelcontextprotocol/ext-apps";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ServiceCase {
  id?: string;
  title?: string;
  status?: string;
  priority?: string;
  customer?: string;
  vehicle?: string;
  createdOn?: string;
}

interface WorkOrderStatus {
  status: string;
  count: number;
}

interface ActivityItem {
  id?: string;
  description: string;
  date?: string;
  type?: string;
}

interface DashboardData {
  dashboardTitle?: string;
  serviceCases?: ServiceCase[];
  workOrderSummary?: WorkOrderStatus[];
  recentActivity?: ActivityItem[];
}

// ─── Mock data for local testing ─────────────────────────────────────────────

const MOCK_DATA: DashboardData = {
  dashboardTitle: "Automotive Service Dashboard",
  serviceCases: [
    { id: "CS-001", title: "Engine light warning", status: "Open", priority: "High", customer: "John Smith", vehicle: "2022 Toyota Camry", createdOn: "2026-05-18" },
    { id: "CS-002", title: "Oil change service", status: "In Progress", priority: "Medium", customer: "Maria Garcia", vehicle: "2021 Honda Civic", createdOn: "2026-05-17" },
    { id: "CS-003", title: "Brake inspection", status: "Open", priority: "High", customer: "Bob Lee", vehicle: "2020 Ford F-150", createdOn: "2026-05-19" },
    { id: "CS-004", title: "Tire rotation", status: "Resolved", priority: "Low", customer: "Emma Johnson", vehicle: "2023 Hyundai Tucson", createdOn: "2026-05-15" },
    { id: "CS-005", title: "A/C not cooling", status: "Open", priority: "Medium", customer: "Carlos Rivera", vehicle: "2019 Chevrolet Malibu", createdOn: "2026-05-19" },
  ],
  workOrderSummary: [
    { status: "Open", count: 12 },
    { status: "In Progress", count: 7 },
    { status: "Waiting for Parts", count: 4 },
    { status: "Completed", count: 31 },
    { status: "Cancelled", count: 2 },
  ],
  recentActivity: [
    { id: "A-1", description: "CS-003 created — Brake inspection for Bob Lee", date: "2026-05-19 09:14", type: "case_created" },
    { id: "A-2", description: "CS-002 updated — Work order assigned to Tech #4", date: "2026-05-19 08:52", type: "case_updated" },
    { id: "A-3", description: "CS-004 resolved — Tire rotation complete", date: "2026-05-18 16:30", type: "case_resolved" },
    { id: "A-4", description: "Work order WO-078 parts ordered", date: "2026-05-18 14:10", type: "work_order" },
    { id: "A-5", description: "CS-001 escalated — Engine light, awaiting diagnostics", date: "2026-05-18 11:00", type: "case_updated" },
  ],
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    padding: "16px",
    minHeight: "100vh",
    backgroundColor: tokens.colorNeutralBackground1,
    fontFamily: tokens.fontFamilyBase,
  },
  header: {
    marginBottom: "16px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "12px",
    marginBottom: "20px",
  },
  summaryCard: {
    padding: "12px 16px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    boxShadow: tokens.shadow4,
  },
  summaryIcon: {
    fontSize: "20px",
    color: tokens.colorBrandForeground1,
  },
  summaryValue: {
    fontSize: "28px",
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
    lineHeight: "1",
  },
  section: {
    marginBottom: "20px",
  },
  sectionTitle: {
    marginBottom: "10px",
    color: tokens.colorNeutralForeground1,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    paddingBottom: "6px",
  },
  workOrderGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
    gap: "8px",
  },
  workOrderCard: {
    padding: "10px 12px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    textAlign: "center",
    boxShadow: tokens.shadow2,
  },
  workOrderCount: {
    fontSize: "24px",
    fontWeight: tokens.fontWeightBold,
    color: tokens.colorBrandForeground1,
  },
  activityList: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  activityItem: {
    padding: "8px 12px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    display: "flex",
    gap: "10px",
    alignItems: "flex-start",
  },
  activityIcon: {
    marginTop: "2px",
    flexShrink: 0,
  },
  activityMeta: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  tableWrapper: {
    overflowX: "auto",
  },
  emptyState: {
    color: tokens.colorNeutralForeground3,
    textAlign: "center",
    padding: "20px",
  },
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function priorityColor(priority?: string): "danger" | "warning" | "informative" | "subtle" {
  const p = (priority ?? "").toLowerCase();
  if (p === "high" || p === "critical") return "danger";
  if (p === "medium") return "warning";
  if (p === "low") return "subtle";
  return "informative";
}

function statusColor(status?: string): "success" | "warning" | "danger" | "informative" | "subtle" {
  const s = (status ?? "").toLowerCase();
  if (s.includes("resolv") || s.includes("complet") || s.includes("closed")) return "success";
  if (s.includes("progress") || s.includes("pending")) return "warning";
  if (s.includes("cancel") || s.includes("escalat")) return "danger";
  if (s.includes("open")) return "informative";
  return "subtle";
}

function activityIcon(type?: string) {
  const t = (type ?? "").toLowerCase();
  if (t.includes("resolv") || t.includes("complet")) return <CheckmarkCircleRegular style={{ color: tokens.colorPaletteGreenForeground1 }} />;
  if (t.includes("creat")) return <AlertRegular style={{ color: tokens.colorBrandForeground1 }} />;
  if (t.includes("work_order")) return <WrenchRegular style={{ color: tokens.colorPaletteMarigoldForeground1 }} />;
  if (t.includes("cancel")) return <DismissCircleRegular style={{ color: tokens.colorPaletteRedForeground1 }} />;
  return <ClockRegular style={{ color: tokens.colorNeutralForeground3 }} />;
}

// ─── Dashboard component ──────────────────────────────────────────────────────

function Dashboard({ data }: { data: DashboardData }) {
  const styles = useStyles();
  const cases = data.serviceCases ?? [];
  const workOrders = data.workOrderSummary ?? [];
  const activity = data.recentActivity ?? [];
  const title = data.dashboardTitle ?? "Automotive Service Dashboard";

  const openCases = cases.filter((c) => statusColor(c.status) === "informative").length;
  const totalWorkOrders = workOrders.reduce((s, w) => s + w.count, 0);
  const highPriorityCases = cases.filter((c) => priorityColor(c.priority) === "danger").length;

  return (
    <div className={styles.root}>
      {/* Header */}
      <div className={styles.header}>
        <VehicleCarRegular fontSize={28} color={tokens.colorBrandForeground1} />
        <Title2>{title}</Title2>
      </div>

      {/* Summary cards */}
      <div className={styles.summaryGrid}>
        <Card className={styles.summaryCard}>
          <CardHeader
            image={<ClipboardBulletListRegular className={styles.summaryIcon} />}
            header={<Caption1>Total Cases</Caption1>}
          />
          <span className={styles.summaryValue}>{cases.length}</span>
          <Caption1>{openCases} open</Caption1>
        </Card>
        <Card className={styles.summaryCard}>
          <CardHeader
            image={<AlertRegular className={styles.summaryIcon} />}
            header={<Caption1>High Priority</Caption1>}
          />
          <span className={styles.summaryValue}>{highPriorityCases}</span>
          <Caption1>require attention</Caption1>
        </Card>
        <Card className={styles.summaryCard}>
          <CardHeader
            image={<WrenchRegular className={styles.summaryIcon} />}
            header={<Caption1>Work Orders</Caption1>}
          />
          <span className={styles.summaryValue}>{totalWorkOrders}</span>
          <Caption1>across all statuses</Caption1>
        </Card>
      </div>

      {/* Service Cases table */}
      <div className={styles.section}>
        <Subtitle1 className={styles.sectionTitle}>Service Cases</Subtitle1>
        {cases.length === 0 ? (
          <Body1 className={styles.emptyState}>No service cases to display</Body1>
        ) : (
          <div className={styles.tableWrapper}>
            <Table size="small" aria-label="Service Cases">
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Case #</TableHeaderCell>
                  <TableHeaderCell>Title</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Priority</TableHeaderCell>
                  <TableHeaderCell>Customer</TableHeaderCell>
                  <TableHeaderCell>Vehicle</TableHeaderCell>
                  <TableHeaderCell>Created</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cases.map((c, i) => (
                  <TableRow key={c.id ?? i}>
                    <TableCell><Caption1>{c.id ?? "—"}</Caption1></TableCell>
                    <TableCell><Body1Strong>{c.title ?? "—"}</Body1Strong></TableCell>
                    <TableCell>
                      <Tooltip content={c.status ?? ""} relationship="label">
                        <Badge appearance="filled" color={statusColor(c.status)}>
                          {c.status ?? "Unknown"}
                        </Badge>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Badge appearance="outline" color={priorityColor(c.priority)}>
                        {c.priority ?? "—"}
                      </Badge>
                    </TableCell>
                    <TableCell><Body1>{c.customer ?? "—"}</Body1></TableCell>
                    <TableCell><Caption1>{c.vehicle ?? "—"}</Caption1></TableCell>
                    <TableCell><Caption1>{c.createdOn ?? "—"}</Caption1></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Work order summary */}
      <div className={styles.section}>
        <Subtitle1 className={styles.sectionTitle}>Work Orders by Status</Subtitle1>
        {workOrders.length === 0 ? (
          <Body1 className={styles.emptyState}>No work order data to display</Body1>
        ) : (
          <div className={styles.workOrderGrid}>
            {workOrders.map((w, i) => (
              <div key={i} className={styles.workOrderCard}>
                <div className={styles.workOrderCount}>{w.count}</div>
                <Subtitle2>{w.status}</Subtitle2>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent activity */}
      <div className={styles.section}>
        <Subtitle1 className={styles.sectionTitle}>Recent Activity</Subtitle1>
        {activity.length === 0 ? (
          <Body1 className={styles.emptyState}>No recent activity</Body1>
        ) : (
          <div className={styles.activityList}>
            {activity.map((a, i) => (
              <div key={a.id ?? i} className={styles.activityItem}>
                <span className={styles.activityIcon}>{activityIcon(a.type)}</span>
                <div className={styles.activityMeta}>
                  <Body1>{a.description}</Body1>
                  {a.date && <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>{a.date}</Caption1>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── App root ─────────────────────────────────────────────────────────────────

function ServiceDashboardApp() {
  const [data, setData] = useState<DashboardData>(MOCK_DATA);
  const [hostContext, setHostContext] = useState<McpUiHostContext | undefined>();

  const { app, error } = useApp({
    appInfo: { name: "Automotive Service Dashboard", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (app) => {
      app.ontoolinput = async (input) => {
        if (input.arguments) {
          setData(input.arguments as DashboardData);
        }
      };

      app.ontoolresult = async (result: CallToolResult) => {
        const sc = (result as any).structuredContent as DashboardData | undefined;
        if (sc) setData(sc);
      };

      app.onteardown = async () => ({ });

      app.onhostcontextchanged = (params) => {
        setHostContext((prev) => ({ ...prev, ...params }));
      };

      app.onerror = console.error;
    },
  });

  useEffect(() => {
    if (app) setHostContext(app.getHostContext());
  }, [app]);

  const isDark = hostContext?.theme === "dark";
  const theme = isDark ? webDarkTheme : webLightTheme;

  if (error) {
    return (
      <FluentProvider theme={webLightTheme}>
        <Dashboard data={MOCK_DATA} />
      </FluentProvider>
    );
  }

  return (
    <FluentProvider theme={theme}>
      <Dashboard data={data} />
    </FluentProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ServiceDashboardApp />
  </StrictMode>
);
