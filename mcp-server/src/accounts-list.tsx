import { useApp } from "@modelcontextprotocol/ext-apps/react";
import {
  Badge,
  Body1,
  Body1Strong,
  Button,
  Caption1,
  FluentProvider,
  Input,
  Spinner,
  Subtitle1,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Title2,
  makeStyles,
  tokens,
  webLightTheme,
} from "@fluentui/react-components";
import {
  BuildingRegular,
  SearchRegular,
  PersonRegular,
  PhoneRegular,
  MailRegular,
  GlobeRegular,
  LocationRegular,
} from "@fluentui/react-icons";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Account {
  id?: string;
  name?: string;
  phone?: string;
  email?: string;
  website?: string;
  city?: string;
  state?: string;
  country?: string;
  status?: string;
  createdOn?: string;
}

interface AccountsData {
  accounts?: Account[];
  totalCount?: number;
}

// ─── Mock data for local testing ─────────────────────────────────────────────

const MOCK_DATA: AccountsData = {
  accounts: [
    { id: "ACC-001", name: "Smith Auto Group", phone: "+1-555-0100", email: "contact@smitauto.com", website: "www.smitauto.com", city: "Austin", state: "TX", country: "USA", status: "Active", createdOn: "2026-01-10" },
    { id: "ACC-002", name: "Garcia Family Motors", phone: "+1-555-0201", email: "info@garciamotors.com", website: "www.garciamotors.com", city: "Houston", state: "TX", country: "USA", status: "Active", createdOn: "2026-02-05" },
    { id: "ACC-003", name: "Lee's Premium Cars", phone: "+1-555-0312", email: "sales@leecars.com", city: "Dallas", state: "TX", country: "USA", status: "Active", createdOn: "2026-02-18" },
    { id: "ACC-004", name: "Johnson Fleet Services", phone: "+1-555-0423", email: "fleet@johnsonserv.com", city: "San Antonio", state: "TX", country: "USA", status: "Inactive", createdOn: "2025-11-20" },
    { id: "ACC-005", name: "Rivera Auto Repairs", phone: "+1-555-0534", email: "repairs@riveraauto.com", city: "El Paso", state: "TX", country: "USA", status: "Active", createdOn: "2026-03-01" },
  ],
  totalCount: 5,
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    padding: "20px",
    minHeight: "100vh",
    backgroundColor: "#ffffff",
    fontFamily: tokens.fontFamilyBase,
  },
  header: {
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  searchBar: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    minWidth: "260px",
  },
  statsRow: {
    display: "flex",
    gap: "16px",
    marginBottom: "16px",
    flexWrap: "wrap",
  },
  statBadge: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "6px 12px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  tableWrapper: {
    overflowX: "auto",
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  tableRow: {
    ":hover": {
      backgroundColor: tokens.colorNeutralBackground2,
    },
  },
  linkCell: {
    color: tokens.colorBrandForeground1,
    textDecoration: "none",
    ":hover": {
      textDecoration: "underline",
    },
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "48px 20px",
    color: tokens.colorNeutralForeground3,
    gap: "12px",
  },
  iconCell: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  loadingWrapper: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "48px",
    gap: "12px",
  },
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function statusBadgeColor(status?: string): "success" | "subtle" | "warning" {
  const s = (status ?? "").toLowerCase();
  if (s === "active") return "success";
  if (s === "inactive") return "subtle";
  return "warning";
}

// ─── Accounts List Component ──────────────────────────────────────────────────

function AccountsList({ data, loading }: { data: AccountsData; loading: boolean }) {
  const styles = useStyles();
  const [searchTerm, setSearchTerm] = useState("");

  const accounts = data.accounts ?? [];
  const filtered = accounts.filter((a) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      a.name?.toLowerCase().includes(term) ||
      a.email?.toLowerCase().includes(term) ||
      a.phone?.toLowerCase().includes(term) ||
      a.city?.toLowerCase().includes(term) ||
      a.country?.toLowerCase().includes(term)
    );
  });

  const activeCount = accounts.filter((a) => (a.status ?? "").toLowerCase() === "active").length;

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <BuildingRegular fontSize={28} color={tokens.colorBrandForeground1} />
          <Title2>Accounts</Title2>
          {data.totalCount !== undefined && (
            <Caption1 style={{ color: tokens.colorNeutralForeground3 }}>
              {data.totalCount} total
            </Caption1>
          )}
        </div>
        <div className={styles.searchBar}>
          <Input
            contentBefore={<SearchRegular />}
            placeholder="Search accounts…"
            value={searchTerm}
            onChange={(_, d) => setSearchTerm(d.value)}
            style={{ width: "100%" }}
          />
        </div>
      </div>

      <div className={styles.statsRow}>
        <div className={styles.statBadge}>
          <BuildingRegular color={tokens.colorBrandForeground1} />
          <Body1Strong>{accounts.length}</Body1Strong>
          <Caption1>Loaded</Caption1>
        </div>
        <div className={styles.statBadge}>
          <PersonRegular color={tokens.colorPaletteGreenForeground1} />
          <Body1Strong>{activeCount}</Body1Strong>
          <Caption1>Active</Caption1>
        </div>
        <div className={styles.statBadge}>
          <PersonRegular color={tokens.colorNeutralForeground3} />
          <Body1Strong>{accounts.length - activeCount}</Body1Strong>
          <Caption1>Inactive</Caption1>
        </div>
      </div>

      {loading ? (
        <div className={styles.loadingWrapper}>
          <Spinner size="medium" />
          <Body1>Loading accounts…</Body1>
        </div>
      ) : accounts.length === 0 ? (
        <div className={styles.emptyState}>
          <BuildingRegular fontSize={40} />
          <Subtitle1>No accounts found</Subtitle1>
          <Caption1>Ask the agent to fetch accounts from Dataverse.</Caption1>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <Table size="small" aria-label="Accounts list">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Account Name</TableHeaderCell>
                <TableHeaderCell>Phone</TableHeaderCell>
                <TableHeaderCell>Email</TableHeaderCell>
                <TableHeaderCell>Website</TableHeaderCell>
                <TableHeaderCell>City / State</TableHeaderCell>
                <TableHeaderCell>Country</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Created</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((a, i) => (
                <TableRow key={a.id ?? i} className={styles.tableRow}>
                  <TableCell>
                    <div className={styles.iconCell}>
                      <BuildingRegular fontSize={16} color={tokens.colorBrandForeground1} />
                      <Body1Strong>{a.name ?? "—"}</Body1Strong>
                    </div>
                  </TableCell>
                  <TableCell>
                    {a.phone ? (
                      <div className={styles.iconCell}>
                        <PhoneRegular fontSize={14} color={tokens.colorNeutralForeground3} />
                        <Caption1>{a.phone}</Caption1>
                      </div>
                    ) : <Caption1>—</Caption1>}
                  </TableCell>
                  <TableCell>
                    {a.email ? (
                      <div className={styles.iconCell}>
                        <MailRegular fontSize={14} color={tokens.colorNeutralForeground3} />
                        <Caption1>{a.email}</Caption1>
                      </div>
                    ) : <Caption1>—</Caption1>}
                  </TableCell>
                  <TableCell>
                    {a.website ? (
                      <div className={styles.iconCell}>
                        <GlobeRegular fontSize={14} color={tokens.colorNeutralForeground3} />
                        <Caption1>{a.website}</Caption1>
                      </div>
                    ) : <Caption1>—</Caption1>}
                  </TableCell>
                  <TableCell>
                    {(a.city || a.state) ? (
                      <div className={styles.iconCell}>
                        <LocationRegular fontSize={14} color={tokens.colorNeutralForeground3} />
                        <Caption1>{[a.city, a.state].filter(Boolean).join(", ")}</Caption1>
                      </div>
                    ) : <Caption1>—</Caption1>}
                  </TableCell>
                  <TableCell><Caption1>{a.country ?? "—"}</Caption1></TableCell>
                  <TableCell>
                    <Badge appearance="filled" color={statusBadgeColor(a.status)} size="small">
                      {a.status ?? "Unknown"}
                    </Badge>
                  </TableCell>
                  <TableCell><Caption1>{a.createdOn ?? "—"}</Caption1></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filtered.length === 0 && searchTerm && (
            <div className={styles.emptyState}>
              <Caption1>No accounts match "{searchTerm}"</Caption1>
              <Button appearance="subtle" size="small" onClick={() => setSearchTerm("")}>
                Clear search
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── App root ─────────────────────────────────────────────────────────────────

function AccountsListApp() {
  const [data, setData] = useState<AccountsData>(MOCK_DATA);
  const [loading, setLoading] = useState(false);

  const { error } = useApp({
    appInfo: { name: "Accounts List", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (app) => {
      app.ontoolinput = async (input) => {
        setLoading(true);
        if (input.arguments) {
          setData(input.arguments as AccountsData);
        }
        setLoading(false);
      };

      app.ontoolresult = async (result: CallToolResult) => {
        const sc = (result as any).structuredContent as AccountsData | undefined;
        if (sc) {
          setData(sc);
          setLoading(false);
        }
      };

      app.onteardown = async () => ({});
      app.onerror = console.error;
    },
  });

  if (error) {
    return (
      <FluentProvider theme={webLightTheme}>
        <AccountsList data={MOCK_DATA} loading={false} />
      </FluentProvider>
    );
  }

  return (
    <FluentProvider theme={webLightTheme}>
      <AccountsList data={data} loading={loading} />
    </FluentProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AccountsListApp />
  </StrictMode>
);
