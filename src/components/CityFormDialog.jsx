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
import LocationCityRoundedIcon from "@mui/icons-material/LocationCityRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CountryFormDialog from "./CountryFormDialog";
import {
  createCityApi,
  updateCityApi,
  getBusinessFormOptionsApi,
} from "../utils/apis/APIs";
import { handleError, handleSuccess } from "../toast";

export default function CityFormDialog({
  open,
  onClose,
  mode = "create",
  initialCity = null,
  countries = [],
  defaultCountryId = "",
  onSuccess,
  onCountryCreated,
  zIndex = 1300,
}) {
  const [formData, setFormData] = useState({
    name: "",
    country_id: "",
    status: true,
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [fetchedCountries, setFetchedCountries] = useState([]);
  const [extraCountries, setExtraCountries] = useState([]);
  const [createCountryOpen, setCreateCountryOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialCity) {
      setFormData({
        name: initialCity.name || "",
        country_id: initialCity.country_id || "",
        status: initialCity.status !== undefined ? Boolean(initialCity.status) : true,
      });
    } else {
      setFormData({
        name: "",
        country_id: defaultCountryId || "",
        status: true,
      });
    }
    setFormErrors({});

    if (!countries || countries.length === 0) {
      getBusinessFormOptionsApi({ scope: "countries" })
        .then((res) => {
          const list = res?.data?.data?.countries;
          if (Array.isArray(list)) setFetchedCountries(list);
        })
        .catch(() => {});
    }
  }, [open, mode, initialCity, defaultCountryId, countries]);

  const baseCountries = countries && countries.length > 0 ? countries : fetchedCountries;
  const countriesList = React.useMemo(() => {
    const map = new Map();
    [...baseCountries, ...extraCountries].forEach((c) => {
      if (c && c.id != null) map.set(String(c.id), c);
    });
    return Array.from(map.values()).sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""))
    );
  }, [baseCountries, extraCountries]);

  const ADD_COUNTRY_OPTION = { id: "__add_new_country__", name: "Add new country", isAddAction: true };
  const countryOptions = React.useMemo(
    () => [ADD_COUNTRY_OPTION, ...countriesList],
    [countriesList]
  );

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = "Required";
    if (!formData.country_id) errors.country_id = "Required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveCity = async () => {
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        country_id: formData.country_id,
        status: formData.status,
      };

      if (mode === "create") {
        const res = await createCityApi(payload);
        if (res && (res.status === 200 || res.status === 201) && res.data?.status === true) {
          handleSuccess("City created successfully!");
          onClose?.();
          onSuccess?.(res.data?.data || null, "create");
        } else {
          const msg = res?.response?.data?.message || res?.data?.message || "Failed to create city";
          handleError(msg);
        }
      } else {
        const res = await updateCityApi(initialCity?.id, payload);
        if (res && res.status === 200 && res.data?.status === true) {
          handleSuccess("City updated successfully!");
          onClose?.();
          onSuccess?.(res.data?.data || null, "edit");
        } else {
          const msg = res?.response?.data?.message || res?.data?.message || "Failed to update city";
          handleError(msg);
        }
      }
    } catch {
      handleError("An error occurred while saving city");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCountry =
    countriesList.find((c) => String(c.id) === String(formData.country_id)) || null;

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
      mt: 0.5,
      mx: 0,
      ".admin-dark-mode &": { color: hasError ? "#f87171" : "#94a3b8" },
    },
  });

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose?.()}
      maxWidth="xs"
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
            <LocationCityRoundedIcon sx={{ fontSize: "21px" }} />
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
              {mode === "create" ? "Create City" : "Edit City"}
            </Typography>
            <Typography
              sx={{
                fontSize: "12.5px",
                color: "#64748b",
                mt: 0.2,
                ".admin-dark-mode &": { color: "#94a3b8" },
              }}
            >
              Add a city and assign it to its country.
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
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.25 }}>
          <Box>
            <Typography sx={fieldLabelSx}>
              City Name <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g. London"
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

          <Box>
            <Typography sx={fieldLabelSx}>
              Country <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <Autocomplete
              options={countryOptions}
              value={selectedCountry}
              getOptionLabel={(opt) => opt?.name || ""}
              isOptionEqualToValue={(opt, val) => String(opt?.id) === String(val?.id)}
              filterOptions={(options, state) => {
                const q = state.inputValue.trim().toLowerCase();
                const addOpt = options.find((o) => o.isAddAction);
                const matches = options.filter(
                  (o) => !o.isAddAction && String(o.name || "").toLowerCase().includes(q)
                );
                return addOpt ? [addOpt, ...matches] : matches;
              }}
              onChange={(_, val) => {
                if (val?.isAddAction) {
                  setCreateCountryOpen(true);
                  return;
                }
                setFormData({ ...formData, country_id: val?.id || "" });
                if (formErrors.country_id) setFormErrors({ ...formErrors, country_id: null });
              }}
              renderOption={(props, option) => {
                if (option.isAddAction) {
                  const { key, ...rest } = props;
                  return (
                    <Box
                      component="li"
                      key={key || "__add_new_country__"}
                      {...rest}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        fontWeight: 700,
                        color: "#2563eb !important",
                        borderBottom: "1px solid #e2e8f0",
                        mb: 0.5,
                        pb: 0.85,
                        ".admin-dark-mode &": {
                          color: "#60a5fa !important",
                          borderBottomColor: "#263148",
                        },
                      }}
                    >
                      <AddRoundedIcon sx={{ fontSize: "17px" }} />
                      <span>Add new country</span>
                    </Box>
                  );
                }
                const { key, ...rest } = props;
                return (
                  <Box component="li" key={key || option.id} {...rest}>
                    {option.name}
                  </Box>
                );
              }}
              autoHighlight
              size="small"
              noOptionsText="No countries found"
              slotProps={{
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
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Search or select country"
                  error={Boolean(formErrors.country_id)}
                  helperText={formErrors.country_id}
                  sx={getFieldSx(Boolean(formErrors.country_id))}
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
          onClick={handleSaveCity}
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
          {submitting ? "Saving..." : mode === "create" ? "Save City" : "Update City"}
        </Button>
      </DialogActions>
      <CountryFormDialog
        open={createCountryOpen}
        onClose={() => setCreateCountryOpen(false)}
        mode="create"
        zIndex={zIndex + 200}
        onSuccess={(createdCountry) => {
          if (createdCountry && createdCountry.id != null) {
            setExtraCountries((prev) => [...prev, createdCountry]);
            setFormData((prev) => ({ ...prev, country_id: createdCountry.id }));
            if (formErrors.country_id) {
              setFormErrors((prev) => ({ ...prev, country_id: null }));
            }
            onCountryCreated?.(createdCountry);
          }
        }}
      />
    </Dialog>
  );
}
