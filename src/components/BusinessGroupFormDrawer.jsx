import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  TextField,
  IconButton,
  Drawer,
  Stack,
  Card,
  Autocomplete,
  CircularProgress,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import {
  createSystemBusinessGroupApi,
  updateSystemBusinessGroupApi,
  searchGroupOwnersApi,
} from "../utils/apis/APIs";
import { handleError, handleSuccess } from "../toast";

const modernInputStyles = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    backgroundColor: "#ffffff",
    fontSize: "14px",
    "& fieldset": { borderColor: "#cbd5e1" },
    "&:hover fieldset": { borderColor: "#94a3b8" },
    "&.Mui-focused fieldset": { borderColor: "#2563eb", borderWidth: "1.5px" },
  },
  "& .MuiInputLabel-root": {
    fontSize: "13.5px",
    color: "#64748b",
  },
};

export default function BusinessGroupFormDrawer({
  open,
  onClose,
  editingGroup = null,
  onSuccess,
  zIndex = 1300,
}) {
  const [formData, setFormData] = useState({
    name: "",
    owner_id: null,
    owner_option: null,
    description: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [formTouched, setFormTouched] = useState({});
  const [formSubmitting, setFormSubmitting] = useState(false);

  const [ownerOptions, setOwnerOptions] = useState([]);
  const [ownerLoading, setOwnerLoading] = useState(false);

  const fetchOwnerOptions = useCallback(async (query = "") => {
    setOwnerLoading(true);
    try {
      const res = await searchGroupOwnersApi(query);
      if (res && (res.status === 200 || res.data?.status)) {
        setOwnerOptions(res.data?.data || []);
      }
    } catch {
      // ignore
    } finally {
      setOwnerLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (editingGroup) {
      const existingOwner = editingGroup.owner
        ? {
            id: editingGroup.owner.id,
            name: editingGroup.owner.name,
            email: editingGroup.owner.email,
            label: `${editingGroup.owner.name} (${editingGroup.owner.email})`,
            sub_label: "Owner",
          }
        : null;

      setFormData({
        name: editingGroup.name || "",
        owner_id: editingGroup.owner?.id || null,
        owner_option: existingOwner,
        description: editingGroup.description || "",
      });
    } else {
      setFormData({
        name: "",
        owner_id: null,
        owner_option: null,
        description: "",
      });
    }
    setFormErrors({});
    setFormTouched({});
    fetchOwnerOptions("");
  }, [open, editingGroup, fetchOwnerOptions]);

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const errors = {};
    if (!formData.name.trim()) {
      errors.name = "Group Name is required";
    }
    if (!formData.owner_id) {
      errors.owner_id = "Group Owner is required";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setFormTouched({ name: true, owner_id: true });
      return;
    }

    setFormSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        owner_id: formData.owner_id,
        description: formData.description,
      };

      const res = editingGroup
        ? await updateSystemBusinessGroupApi(editingGroup.id, payload)
        : await createSystemBusinessGroupApi(payload);

      if (res && (res.status === 200 || res.status === 201 || res.data?.status)) {
        handleSuccess(
          editingGroup
            ? "Business group updated successfully"
            : "Business group created successfully"
        );
        onClose?.();
        onSuccess?.(res?.data?.data || null, editingGroup ? "edit" : "create");
      } else {
        handleError(res?.data?.message || "Operation failed");
      }
    } catch {
      handleError("Error saving business group");
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={() => !formSubmitting && onClose?.()}
      sx={{ zIndex }}
      PaperProps={{
        sx: {
          width: { xs: "100%", sm: "540px", md: "620px" },
          maxWidth: "100vw",
          p: 0,
          backgroundColor: "#f8fafc",
          boxShadow: "-8px 0 32px rgba(15, 23, 42, 0.08)",
        },
      }}
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleFormSubmit}
        sx={{ display: "flex", flexDirection: "column", height: "100%" }}
      >
        {/* Header */}
        <Box
          sx={{
            p: 2.5,
            backgroundColor: "#ffffff",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            ".admin-dark-mode &": {
              backgroundColor: "#0f172a",
              borderBottomColor: "#1e293b",
            },
          }}
        >
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: "20px", color: "#0f172a" }}>
              {editingGroup ? "Edit Business Group" : "Create Business Group"}
            </Typography>
            <Typography sx={{ fontSize: "12.5px", color: "#64748b", mt: 0.3, ".admin-dark-mode &": { color: "#94a3b8 !important" } }}>
              Groups organize businesses under a common owner for consolidated reporting and access.
            </Typography>
          </Box>
          <IconButton
            onClick={() => !formSubmitting && onClose?.()}
            sx={{ color: "#94a3b8" }}
          >
            <CloseRoundedIcon />
          </IconButton>
        </Box>

        {/* Form Body Cards */}
        <Box sx={{ p: { xs: 2, sm: 3 }, flexGrow: 1, overflowY: "auto" }}>
          <Stack spacing={2.5}>
            <Card
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: "14px",
                border: "1px solid #e2e8f0",
                backgroundColor: "#ffffff",
              }}
            >
              <Typography sx={{ fontWeight: 700, fontSize: "14px", color: "#334155", mb: 2 }}>
                Group Information
              </Typography>

              <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                {/* Group Name with Inline Validation */}
                <TextField
                  fullWidth
                  size="small"
                  label="Group Name *"
                  placeholder="e.g. My Business TV"
                  value={formData.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData((prev) => ({ ...prev, name: val }));
                    if (formTouched.name) {
                      setFormErrors((prev) => ({
                        ...prev,
                        name: !val.trim() ? "Group Name is required" : "",
                      }));
                    }
                  }}
                  onBlur={() => {
                    setFormTouched((prev) => ({ ...prev, name: true }));
                    if (!formData.name.trim()) {
                      setFormErrors((prev) => ({ ...prev, name: "Group Name is required" }));
                    }
                  }}
                  error={Boolean(formTouched.name && formErrors.name)}
                  helperText={formTouched.name && formErrors.name}
                  sx={modernInputStyles}
                />

                {/* Group Owner with Inline Validation */}
                <Box>
                  <Autocomplete
                    size="small"
                    openOnFocus
                    options={ownerOptions}
                    slotProps={{ popper: { sx: { zIndex: zIndex + 100 } } }}
                    getOptionLabel={(option) => {
                      if (typeof option === "string") return option;
                      if (!option) return "";
                      return option.name && option.email
                        ? `${option.name} (${option.email})`
                        : option.name || option.email || "";
                    }}
                    isOptionEqualToValue={(option, value) => option?.id === value?.id}
                    value={formData.owner_option}
                    loading={ownerLoading}
                    filterOptions={(options, state) => {
                      const input = (state.inputValue || "").toLowerCase().trim();
                      if (!input) return options;
                      return options.filter((opt) => {
                        const name = (opt.name || "").toLowerCase();
                        const email = (opt.email || "").toLowerCase();
                        const phone = (opt.phone || "").toLowerCase();
                        return name.includes(input) || email.includes(input) || phone.includes(input);
                      });
                    }}
                    onInputChange={(_, newInputValue, reason) => {
                      if (reason === "input") {
                        fetchOwnerOptions(newInputValue);
                      }
                    }}
                    onChange={(_, newValue) => {
                      const ownerId = newValue ? newValue.id : null;
                      setFormData((prev) => ({
                        ...prev,
                        owner_id: ownerId,
                        owner_option: newValue,
                      }));
                      if (formTouched.owner_id) {
                        setFormErrors((prev) => ({
                          ...prev,
                          owner_id: !ownerId ? "Group Owner is required" : "",
                        }));
                      }
                    }}
                    renderOption={(props, option) => (
                      <Box
                        component="li"
                        {...props}
                        key={option.id}
                        sx={{
                          display: "flex !important",
                          flexDirection: "column",
                          alignItems: "flex-start !important",
                          py: 1.2,
                          px: 1.8,
                          borderBottom: "1px solid #f1f5f9",
                          "&:hover": { bgcolor: "#f8fafc" },
                          cursor: "pointer",
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, width: "100%" }}>
                          <Typography sx={{ fontWeight: 600, fontSize: "13.5px", color: "#0f172a" }}>
                            {option.name}
                          </Typography>
                          <Typography sx={{ fontSize: "12.5px", color: "#2563eb", fontWeight: 500 }}>
                            ({option.email})
                          </Typography>
                        </Box>
                        <Typography sx={{ fontSize: "12px", color: "#94a3b8", mt: 0.3 }}>
                          {option.sub_label || `Owns ${option.businesses_count || 0} businesses`}
                        </Typography>
                      </Box>
                    )}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Group Owner *"
                        placeholder="Search group owner by name or email"
                        onBlur={() => {
                          setFormTouched((prev) => ({ ...prev, owner_id: true }));
                          if (!formData.owner_id) {
                            setFormErrors((prev) => ({ ...prev, owner_id: "Group Owner is required" }));
                          }
                        }}
                        error={Boolean(formTouched.owner_id && formErrors.owner_id)}
                        helperText={formTouched.owner_id && formErrors.owner_id}
                        sx={modernInputStyles}
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {ownerLoading ? <CircularProgress color="inherit" size={18} /> : null}
                              {params.InputProps.endAdornment}
                            </>
                          ),
                        }}
                      />
                    )}
                  />
                  {!formErrors.owner_id && (
                    <Typography sx={{ color: "#94a3b8", fontSize: "12px", mt: 0.6, pl: 0.5 }}>
                      The user responsible for this group. When created, all businesses owned by this owner will be grouped together.
                    </Typography>
                  )}
                </Box>

                {/* Description */}
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  size="small"
                  label="Description (Optional)"
                  placeholder="Add notes about this business group..."
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  sx={modernInputStyles}
                />
              </Box>
            </Card>
          </Stack>
        </Box>

        {/* Footer Actions */}
        <Box
          sx={{
            p: 2.5,
            backgroundColor: "#ffffff",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "flex-end",
            gap: 1.5,
            ".admin-dark-mode &": {
              backgroundColor: "#0f172a",
              borderTopColor: "#1e293b",
            },
          }}
        >
          <Button
            variant="outlined"
            onClick={() => onClose?.()}
            disabled={formSubmitting}
            sx={{
              textTransform: "none",
              borderRadius: "10px",
              px: 2.5,
              color: "#64748b",
              borderColor: "#cbd5e1",
              fontWeight: 600,
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={formSubmitting}
            startIcon={<SaveRoundedIcon />}
            sx={{
              backgroundColor: "#2563eb",
              textTransform: "none",
              fontWeight: 600,
              borderRadius: "10px",
              px: 3,
              boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
              "&:hover": { backgroundColor: "#1d4ed8" },
            }}
          >
            {formSubmitting ? (
              <CircularProgress size={20} color="inherit" />
            ) : editingGroup ? (
              "Save Changes"
            ) : (
              "Save"
            )}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}
