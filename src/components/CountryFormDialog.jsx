import React, { useState, useEffect } from "react";
import {
  Autocomplete,
  Box,
  Typography,
  Button,
  TextField,
  IconButton,
  Dialog,
  DialogContent,
  DialogActions,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import PublicRoundedIcon from "@mui/icons-material/PublicRounded";
import { createCountryApi, updateCountryApi } from "../utils/apis/APIs";
import { handleError, handleSuccess } from "../toast";

const PRIORITY_CURRENCIES = [
  "GBP", "USD", "PKR", "SAR", "EUR", "CHF", "SEK", "NOK", "DKK", "PLN",
  "AED", "AUD", "CAD", "INR", "JPY", "CNY", "TRY", "NZD", "SGD", "HKD",
  "AFN", "ALL", "DZD", "AOA", "XCD", "ARS", "AMD", "AWG", "MXN", "BRL", "ZAR",
];

const FALLBACK_CURRENCY_NAMES = {
  GBP: "British Pound",
  USD: "US Dollar",
  PKR: "Pakistani Rupee",
  SAR: "Saudi Riyal",
  EUR: "Euro",
  CHF: "Swiss Franc",
  SEK: "Swedish Krona",
  NOK: "Norwegian Krone",
  DKK: "Danish Krone",
  PLN: "Polish Zloty",
  AED: "UAE Dirham",
  AUD: "Australian Dollar",
  CAD: "Canadian Dollar",
  INR: "Indian Rupee",
  JPY: "Japanese Yen",
  CNY: "Chinese Yuan",
  TRY: "Turkish Lira",
  NZD: "New Zealand Dollar",
  SGD: "Singapore Dollar",
  HKD: "Hong Kong Dollar",
};

const ALL_CURRENCIES = (() => {
  let codes = [...PRIORITY_CURRENCIES];
  try {
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      const supported = Intl.supportedValuesOf("currency");
      const rest = supported.filter((c) => !PRIORITY_CURRENCIES.includes(c)).sort();
      codes = [...PRIORITY_CURRENCIES, ...rest];
    }
  } catch {
    codes = [...PRIORITY_CURRENCIES];
  }

  let displayNames = null;
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      displayNames = new Intl.DisplayNames(["en"], { type: "currency" });
    }
  } catch {
    displayNames = null;
  }

  return codes.map((code) => {
    let name = FALLBACK_CURRENCY_NAMES[code] || "";
    if (!name && displayNames) {
      try {
        name = displayNames.of(code) || "";
      } catch {
        name = "";
      }
    }
    return {
      code,
      label: name && name !== code ? `${code} - ${name}` : code,
    };
  });
})();

const FALLBACK_TIME_ZONES = [
  "Africa/Abidjan",
  "Africa/Accra",
  "Africa/Addis_Ababa",
  "Africa/Algiers",
  "Asia/Kabul",
  "Europe/Tirane",
  "Pacific/Pago_Pago",
  "Europe/Andorra",
  "Africa/Luanda",
  "America/Anguilla",
  "America/Antigua",
  "America/Argentina/Buenos_Aires",
  "Asia/Yerevan",
  "America/Aruba",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Australia/Perth",
  "Europe/Vienna",
  "Europe/Brussels",
  "America/Toronto",
  "America/Vancouver",
  "Europe/Berlin",
  "Europe/Paris",
  "Europe/Rome",
  "Europe/Madrid",
  "Europe/London",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Tokyo",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
];

const ALL_TIME_ZONES = (() => {
  try {
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      const supported = Intl.supportedValuesOf("timeZone");
      if (Array.isArray(supported) && supported.length > 0) {
        return supported;
      }
    }
  } catch {
    // fallback below
  }
  return FALLBACK_TIME_ZONES;
})();

export default function CountryFormDialog({
  open,
  onClose,
  mode = "create",
  initialCountry = null,
  onSuccess,
  zIndex = 1300,
}) {
  const [formData, setFormData] = useState({
    name: "",
    nice_name: "",
    iso3: "",
    iso: "",
    phone_code: "",
    num_code: "",
    currency: "USD",
    time_zone: "Europe/London",
    status: true,
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialCountry) {
      setFormData({
        name: initialCountry.name || "",
        nice_name: initialCountry.nice_name || "",
        iso3: initialCountry.iso3 || "",
        iso: initialCountry.iso || "",
        phone_code: initialCountry.phone_code || "",
        num_code: initialCountry.num_code || "",
        currency: initialCountry.currency || "USD",
        time_zone: initialCountry.time_zone || "Europe/London",
        status: initialCountry.status !== undefined ? Boolean(initialCountry.status) : true,
      });
    } else {
      setFormData({
        name: "",
        nice_name: "",
        iso3: "",
        iso: "",
        phone_code: "",
        num_code: "",
        currency: "USD",
        time_zone: "Europe/London",
        status: true,
      });
    }
    setFormErrors({});
  }, [open, mode, initialCountry]);

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = "Required";
    if (!formData.iso3.trim()) errors.iso3 = "Required";
    if (!formData.iso.trim()) errors.iso = "Required";
    if (!formData.phone_code.toString().trim()) errors.phone_code = "Required";
    if (!formData.num_code.toString().trim()) errors.num_code = "Required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveCountry = async () => {
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        nice_name: formData.nice_name.trim() || formData.name.trim(),
        iso3: formData.iso3.trim().toUpperCase(),
        iso: formData.iso.trim().toUpperCase(),
        phone_code: formData.phone_code.toString().trim(),
        num_code: formData.num_code.toString().trim(),
        currency: formData.currency,
        time_zone: formData.time_zone,
        status: formData.status,
      };

      if (mode === "create") {
        const res = await createCountryApi(payload);
        if (res && (res.status === 200 || res.status === 201) && res.data?.status === true) {
          handleSuccess("Country created successfully!");
          onClose?.();
          onSuccess?.(res.data?.data || null, "create");
        } else {
          const msg = res?.response?.data?.message || res?.data?.message || "Failed to create country";
          handleError(msg);
        }
      } else {
        const res = await updateCountryApi(initialCountry?.id, payload);
        if (res && res.status === 200 && res.data?.status === true) {
          handleSuccess("Country updated successfully!");
          onClose?.();
          onSuccess?.(res.data?.data || null, "edit");
        } else {
          const msg = res?.response?.data?.message || res?.data?.message || "Failed to update country";
          handleError(msg);
        }
      }
    } catch {
      handleError("An error occurred while saving country");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldLabelSx = {
    fontSize: "12.5px",
    fontWeight: 600,
    color: "#334155",
    mb: 0.6,
    ".admin-dark-mode &": { color: "#cbd5e1" },
  };

  const getFieldSx = (hasError = false) => ({
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
      fontSize: "13.5px",
      backgroundColor: "#f8fafc",
      transition: "all 0.15s ease",
      "& fieldset": { borderColor: hasError ? "#ef4444" : "#cbd5e1" },
      "&:hover fieldset": { borderColor: hasError ? "#ef4444" : "#94a3b8" },
      "&.Mui-focused": {
        backgroundColor: "#ffffff",
        boxShadow: hasError
          ? "0 0 0 3px rgba(239, 68, 68, 0.12)"
          : "0 0 0 3px rgba(37, 99, 235, 0.12)",
        "& fieldset": {
          borderColor: hasError ? "#ef4444" : "#2563eb",
          borderWidth: "1.5px",
        },
      },
      ".admin-dark-mode &": {
        backgroundColor: "#161d2f",
        color: "#f8fafc",
        "& fieldset": { borderColor: hasError ? "#ef4444" : "#263148" },
        "&:hover fieldset": { borderColor: hasError ? "#ef4444" : "#3b4c6e" },
        "&.Mui-focused": {
          backgroundColor: "#0f172a",
          "& fieldset": { borderColor: hasError ? "#ef4444" : "#3b82f6" },
        },
      },
    },
    "& .MuiFormHelperText-root": {
      fontSize: "11px",
      color: hasError ? "#ef4444" : "#64748b",
      lineHeight: 1.35,
      mt: 0.5,
      mx: 0,
      ".admin-dark-mode &": { color: hasError ? "#f87171" : "#94a3b8" },
    },
  });

  const autocompleteSlotProps = {
    popper: { sx: { zIndex: zIndex + 100 } },
    paper: {
      sx: {
        mt: 0.5,
        borderRadius: "12px",
        border: "1px solid #e2e8f0",
        boxShadow: "0 14px 30px rgba(15, 23, 42, 0.14)",
        ".admin-dark-mode &": {
          backgroundColor: "#161d2f",
          borderColor: "#263148",
          color: "#f1f5f9",
        },
      },
    },
    listbox: {
      sx: {
        p: 0.5,
        maxHeight: 220,
        "& .MuiAutocomplete-option": {
          fontSize: "13px",
          borderRadius: "8px",
          "&:hover, &.Mui-focused": {
            backgroundColor: "#eff6ff",
            color: "#1d4ed8",
            ".admin-dark-mode &": {
              backgroundColor: "rgba(59, 130, 246, 0.16)",
              color: "#60a5fa",
            },
          },
          "&[aria-selected='true']": {
            backgroundColor: "#eff6ff",
            color: "#2563eb",
            fontWeight: 600,
            ".admin-dark-mode &": {
              backgroundColor: "rgba(59, 130, 246, 0.22)",
              color: "#93c5fd",
            },
          },
        },
      },
    },
  };

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose?.()}
      maxWidth="sm"
      fullWidth
      sx={{ zIndex }}
      PaperProps={{
        sx: {
          borderRadius: "18px",
          boxShadow: "0 25px 60px -12px rgba(15, 23, 42, 0.25)",
          overflow: "hidden",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
          ".admin-dark-mode &": {
            backgroundColor: "#0f172a",
            borderColor: "#1e293b",
          },
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          px: 3,
          py: 2.25,
          borderBottom: "1px solid #e2e8f0",
          ".admin-dark-mode &": { borderBottomColor: "#1e293b" },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: "12px",
              bgcolor: "#eff6ff",
              border: "1px solid #dbeafe",
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              ".admin-dark-mode &": {
                bgcolor: "rgba(37, 99, 235, 0.16)",
                borderColor: "rgba(59, 130, 246, 0.3)",
                color: "#60a5fa",
              },
            }}
          >
            <PublicRoundedIcon sx={{ fontSize: "21px" }} />
          </Box>
          <Box>
            <Typography
              sx={{
                fontWeight: 700,
                fontSize: "17px",
                color: "#0f172a",
                lineHeight: 1.25,
                ".admin-dark-mode &": { color: "#f8fafc" },
              }}
            >
              {mode === "create" ? "Create Country" : "Edit Country"}
            </Typography>
            <Typography
              sx={{
                fontSize: "12.5px",
                color: "#64748b",
                mt: 0.2,
                ".admin-dark-mode &": { color: "#94a3b8" },
              }}
            >
              Configure ISO codes, dialing prefix, default currency, and timezone.
            </Typography>
          </Box>
        </Box>

        <IconButton
          size="small"
          onClick={() => onClose?.()}
          disabled={submitting}
          sx={{
            width: 34,
            height: 34,
            border: "1px solid #e2e8f0",
            color: "#64748b",
            "&:hover": { bgcolor: "#f1f5f9", color: "#0f172a" },
            ".admin-dark-mode &": {
              borderColor: "#263148",
              color: "#94a3b8",
              "&:hover": { bgcolor: "#1e293b", color: "#f8fafc" },
            },
          }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Box>

      <DialogContent sx={{ px: 3, py: 2.75 }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
            gap: 2.25,
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>
              Country Name <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. United Kingdom"
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (formErrors.name) setFormErrors({ ...formErrors, name: null });
              }}
              error={Boolean(formErrors.name)}
              helperText={formErrors.name}
              sx={getFieldSx(Boolean(formErrors.name))}
            />
          </Box>

          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>Nice Name</Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. United Kingdom"
              value={formData.nice_name}
              onChange={(e) => setFormData({ ...formData, nice_name: e.target.value })}
              sx={getFieldSx(false)}
            />
          </Box>

          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>
              ISO3 <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. GBR"
              value={formData.iso3}
              onChange={(e) => {
                setFormData({ ...formData, iso3: e.target.value.toUpperCase() });
                if (formErrors.iso3) setFormErrors({ ...formErrors, iso3: null });
              }}
              inputProps={{ maxLength: 3 }}
              error={Boolean(formErrors.iso3)}
              helperText={formErrors.iso3}
              sx={getFieldSx(Boolean(formErrors.iso3))}
            />
          </Box>

          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>
              ISO <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. GB"
              value={formData.iso}
              onChange={(e) => {
                setFormData({ ...formData, iso: e.target.value.toUpperCase() });
                if (formErrors.iso) setFormErrors({ ...formErrors, iso: null });
              }}
              inputProps={{ maxLength: 2 }}
              error={Boolean(formErrors.iso)}
              helperText={formErrors.iso}
              sx={getFieldSx(Boolean(formErrors.iso))}
            />
          </Box>

          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>
              Phone Code <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. 44"
              value={formData.phone_code}
              onChange={(e) => {
                setFormData({ ...formData, phone_code: e.target.value });
                if (formErrors.phone_code) setFormErrors({ ...formErrors, phone_code: null });
              }}
              error={Boolean(formErrors.phone_code)}
              helperText={formErrors.phone_code}
              sx={getFieldSx(Boolean(formErrors.phone_code))}
            />
          </Box>

          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>
              Num Code <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. 826"
              value={formData.num_code}
              onChange={(e) => {
                setFormData({ ...formData, num_code: e.target.value });
                if (formErrors.num_code) setFormErrors({ ...formErrors, num_code: null });
              }}
              error={Boolean(formErrors.num_code)}
              helperText={formErrors.num_code}
              sx={getFieldSx(Boolean(formErrors.num_code))}
            />
          </Box>

          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>Default Currency</Typography>
            <Autocomplete
              options={ALL_CURRENCIES}
              value={
                ALL_CURRENCIES.find((c) => c.code === formData.currency) ||
                (formData.currency ? { code: formData.currency, label: formData.currency } : null)
              }
              getOptionLabel={(opt) => (typeof opt === "string" ? opt : opt?.label || "")}
              isOptionEqualToValue={(opt, val) => opt?.code === val?.code}
              onChange={(_, val) => setFormData({ ...formData, currency: val?.code || "USD" })}
              disableClearable
              autoHighlight
              size="small"
              slotProps={autocompleteSlotProps}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Select currency"
                  helperText="New businesses in this country start with this currency."
                  sx={getFieldSx(false)}
                />
              )}
            />
          </Box>

          <Box sx={{ minWidth: 0, width: "100%" }}>
            <Typography sx={fieldLabelSx}>Time Zone</Typography>
            <Autocomplete
              options={ALL_TIME_ZONES}
              value={formData.time_zone || null}
              onChange={(_, val) => setFormData({ ...formData, time_zone: val || "Europe/London" })}
              disableClearable
              autoHighlight
              size="small"
              slotProps={autocompleteSlotProps}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Select time zone"
                  helperText="Receipts and emails display dates in this zone."
                  sx={getFieldSx(false)}
                />
              )}
            />
          </Box>
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2,
          bgcolor: "#f8fafc",
          borderTop: "1px solid #e2e8f0",
          justifyContent: "flex-end",
          gap: 1.25,
          ".admin-dark-mode &": {
            bgcolor: "#0b1120",
            borderTopColor: "#1e293b",
          },
        }}
      >
        <Button
          onClick={() => onClose?.()}
          disabled={submitting}
          sx={{
            color: "#475569",
            fontWeight: 600,
            fontSize: "13.5px",
            textTransform: "none",
            borderRadius: "10px",
            px: 2.25,
            py: 0.8,
            border: "1px solid #cbd5e1",
            bgcolor: "#ffffff",
            "&:hover": { bgcolor: "#f1f5f9", borderColor: "#94a3b8" },
            ".admin-dark-mode &": {
              color: "#cbd5e1",
              bgcolor: "#161d2f",
              borderColor: "#263148",
              "&:hover": { bgcolor: "#1e293b", borderColor: "#3b4c6e" },
            },
          }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          startIcon={<SaveRoundedIcon />}
          onClick={handleSaveCountry}
          disabled={submitting}
          sx={{
            backgroundColor: "#2563eb",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "13.5px",
            textTransform: "none",
            borderRadius: "10px",
            px: 3,
            py: 0.85,
            boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
            "&:hover": { backgroundColor: "#1d4ed8" },
          }}
        >
          {submitting ? "Saving..." : mode === "create" ? "Save Country" : "Update Country"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
