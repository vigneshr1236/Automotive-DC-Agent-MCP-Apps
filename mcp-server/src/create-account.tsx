import { useApp } from "@modelcontextprotocol/ext-apps/react";
import {
  Body1,
  Body1Strong,
  Button,
  Caption1,
  Divider,
  Field,
  FluentProvider,
  Input,
  Spinner,
  Textarea,
  Title2,
  Toast,
  ToastBody,
  ToastTitle,
  Toaster,
  makeStyles,
  tokens,
  useId,
  useToastController,
  webLightTheme,
} from "@fluentui/react-components";
import {
  BuildingRegular,
  CheckmarkCircleRegular,
  DismissRegular,
  MailRegular,
  PhoneRegular,
  GlobeRegular,
  LocationRegular,
  PersonAddRegular,
} from "@fluentui/react-icons";
import type { App } from "@modelcontextprotocol/ext-apps";
import { StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AccountFormData {
  name: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  city: string;
  state: string;
  country: string;
  description: string;
}

type SubmitStatus = "idle" | "submitting" | "success" | "error";

// ─── Styles ───────────────────────────────────────────────────────────────────

const useStyles = makeStyles({
  root: {
    padding: "24px",
    minHeight: "100vh",
    backgroundColor: "#ffffff",
    fontFamily: tokens.fontFamilyBase,
    maxWidth: "800px",
    margin: "0 auto",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "8px",
  },
  subtitle: {
    color: tokens.colorNeutralForeground3,
    marginBottom: "24px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "0px",
  },
  sectionLabel: {
    color: tokens.colorNeutralForeground2,
    marginBottom: "12px",
    marginTop: "16px",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  twoCol: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px",
    marginBottom: "4px",
  },
  oneCol: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "16px",
    marginBottom: "4px",
  },
  threeCol: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr 1fr",
    gap: "16px",
    marginBottom: "4px",
  },
  actions: {
    display: "flex",
    gap: "12px",
    justifyContent: "flex-end",
    marginTop: "24px",
    paddingTop: "16px",
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  requiredNote: {
    color: tokens.colorNeutralForeground3,
    marginBottom: "16px",
  },
  successBanner: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px 16px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorPaletteGreenBackground1,
    border: `1px solid ${tokens.colorPaletteGreenBorder1}`,
    marginBottom: "16px",
    color: tokens.colorPaletteGreenForeground1,
  },
  errorBanner: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px 16px",
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorPaletteRedBackground1,
    border: `1px solid ${tokens.colorPaletteRedBorder1}`,
    marginBottom: "16px",
    color: tokens.colorPaletteRedForeground1,
  },
});

// ─── Create Account Form ──────────────────────────────────────────────────────

const EMPTY_FORM: AccountFormData = {
  name: "",
  phone: "",
  email: "",
  website: "",
  address: "",
  city: "",
  state: "",
  country: "",
  description: "",
};

function CreateAccountForm({ appRef }: { appRef: React.MutableRefObject<App | null> }) {
  const styles = useStyles();
  const toasterId = useId("toaster");
  const { dispatchToast } = useToastController(toasterId);

  const [form, setForm] = useState<AccountFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<AccountFormData>>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");

  const set = (field: keyof AccountFormData) => (
    _: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    data: { value: string }
  ) => {
    setForm((prev) => ({ ...prev, [field]: data.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  function validate(): boolean {
    const newErrors: Partial<AccountFormData> = {};
    if (!form.name.trim()) newErrors.name = "Account name is required";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = "Enter a valid email address";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setStatus("submitting");

    const fields: string[] = [`Account Name: ${form.name}`];
    if (form.phone) fields.push(`Phone: ${form.phone}`);
    if (form.email) fields.push(`Email: ${form.email}`);
    if (form.website) fields.push(`Website: ${form.website}`);
    if (form.address) fields.push(`Street Address: ${form.address}`);
    if (form.city) fields.push(`City: ${form.city}`);
    if (form.state) fields.push(`State/Province: ${form.state}`);
    if (form.country) fields.push(`Country: ${form.country}`);
    if (form.description) fields.push(`Description: ${form.description}`);

    const message =
      `Please create a new account record in Dataverse with the following details:\n` +
      fields.map((f) => `- ${f}`).join("\n") +
      `\n\nUse the create_record tool on the account table. Confirm once the record is created.`;

    try {
      if (appRef.current) {
        await appRef.current.sendMessage(message);
        setStatus("success");
        setStatusMessage(`Account "${form.name}" submitted to agent for creation in Dataverse.`);
        dispatchToast(
          <Toast>
            <ToastTitle>Account Created</ToastTitle>
            <ToastBody>The agent is creating "{form.name}" in Dataverse.</ToastBody>
          </Toast>,
          { intent: "success" }
        );
        setForm(EMPTY_FORM);
      } else {
        throw new Error("App not connected");
      }
    } catch (err) {
      setStatus("error");
      setStatusMessage("Failed to send to agent. Please try again.");
      dispatchToast(
        <Toast>
          <ToastTitle>Error</ToastTitle>
          <ToastBody>Could not send the create request to the agent.</ToastBody>
        </Toast>,
        { intent: "error" }
      );
    }
  }

  function handleReset() {
    setForm(EMPTY_FORM);
    setErrors({});
    setStatus("idle");
    setStatusMessage("");
  }

  return (
    <div className={styles.root}>
      <Toaster toasterId={toasterId} position="top-end" />

      <div className={styles.header}>
        <PersonAddRegular fontSize={28} color={tokens.colorBrandForeground1} />
        <Title2>Create New Account</Title2>
      </div>
      <Caption1 className={styles.subtitle}>
        Fill in the details below. The agent will create this account in Dataverse.
      </Caption1>

      {status === "success" && (
        <div className={styles.successBanner}>
          <CheckmarkCircleRegular fontSize={20} />
          <Body1>{statusMessage}</Body1>
        </div>
      )}
      {status === "error" && (
        <div className={styles.errorBanner}>
          <DismissRegular fontSize={20} />
          <Body1>{statusMessage}</Body1>
        </div>
      )}

      <Caption1 className={styles.requiredNote}>Fields marked * are required</Caption1>

      <div className={styles.form}>
        {/* Basic Info */}
        <div className={styles.sectionLabel}>
          <BuildingRegular fontSize={16} color={tokens.colorBrandForeground1} />
          <Body1Strong>Basic Information</Body1Strong>
        </div>

        <div className={styles.twoCol}>
          <Field
            label="Account Name *"
            validationMessage={errors.name}
            validationState={errors.name ? "error" : "none"}
          >
            <Input
              value={form.name}
              onChange={set("name")}
              placeholder="e.g. Smith Auto Group"
              disabled={status === "submitting"}
            />
          </Field>
          <Field label="Description">
            <Input
              value={form.description}
              onChange={set("description")}
              placeholder="Brief description"
              disabled={status === "submitting"}
            />
          </Field>
        </div>

        <Divider style={{ margin: "16px 0 4px" }} />

        {/* Contact Info */}
        <div className={styles.sectionLabel}>
          <PhoneRegular fontSize={16} color={tokens.colorBrandForeground1} />
          <Body1Strong>Contact Information</Body1Strong>
        </div>

        <div className={styles.twoCol}>
          <Field label="Phone" validationMessage={errors.phone} validationState={errors.phone ? "error" : "none"}>
            <Input
              contentBefore={<PhoneRegular />}
              value={form.phone}
              onChange={set("phone")}
              placeholder="+1-555-0100"
              disabled={status === "submitting"}
            />
          </Field>
          <Field label="Email" validationMessage={errors.email} validationState={errors.email ? "error" : "none"}>
            <Input
              contentBefore={<MailRegular />}
              value={form.email}
              onChange={set("email")}
              placeholder="contact@company.com"
              type="email"
              disabled={status === "submitting"}
            />
          </Field>
        </div>

        <div className={styles.oneCol}>
          <Field label="Website">
            <Input
              contentBefore={<GlobeRegular />}
              value={form.website}
              onChange={set("website")}
              placeholder="www.company.com"
              disabled={status === "submitting"}
            />
          </Field>
        </div>

        <Divider style={{ margin: "16px 0 4px" }} />

        {/* Address */}
        <div className={styles.sectionLabel}>
          <LocationRegular fontSize={16} color={tokens.colorBrandForeground1} />
          <Body1Strong>Address</Body1Strong>
        </div>

        <div className={styles.oneCol}>
          <Field label="Street Address">
            <Input
              value={form.address}
              onChange={set("address")}
              placeholder="123 Main Street"
              disabled={status === "submitting"}
            />
          </Field>
        </div>

        <div className={styles.threeCol}>
          <Field label="City">
            <Input
              value={form.city}
              onChange={set("city")}
              placeholder="Austin"
              disabled={status === "submitting"}
            />
          </Field>
          <Field label="State / Province">
            <Input
              value={form.state}
              onChange={set("state")}
              placeholder="TX"
              disabled={status === "submitting"}
            />
          </Field>
          <Field label="Country">
            <Input
              value={form.country}
              onChange={set("country")}
              placeholder="USA"
              disabled={status === "submitting"}
            />
          </Field>
        </div>

        <div className={styles.actions}>
          <Button
            appearance="subtle"
            onClick={handleReset}
            disabled={status === "submitting"}
            icon={<DismissRegular />}
          >
            Reset
          </Button>
          <Button
            appearance="primary"
            onClick={handleSubmit}
            disabled={status === "submitting"}
            icon={status === "submitting" ? <Spinner size="tiny" /> : <CheckmarkCircleRegular />}
          >
            {status === "submitting" ? "Creating…" : "Create Account"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── App root ─────────────────────────────────────────────────────────────────

function CreateAccountApp() {
  const appRef = useRef<App | null>(null);

  const { error } = useApp({
    appInfo: { name: "Create Account", version: "1.0.0" },
    capabilities: {},
    onAppCreated: (app) => {
      appRef.current = app;
      app.onteardown = async () => ({});
      app.onerror = console.error;
    },
  });

  if (error) {
    return (
      <FluentProvider theme={webLightTheme}>
        <CreateAccountForm appRef={appRef} />
      </FluentProvider>
    );
  }

  return (
    <FluentProvider theme={webLightTheme}>
      <CreateAccountForm appRef={appRef} />
    </FluentProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CreateAccountApp />
  </StrictMode>
);
