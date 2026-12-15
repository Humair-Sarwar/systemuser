import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Box,
  Typography,
  Button,
  Paper,
  Chip,
  IconButton,
  Drawer,
  TextField,
  Checkbox,
  InputAdornment,
} from "@mui/material";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DoneAllRoundedIcon from "@mui/icons-material/DoneAllRounded";
import RemoveDoneRoundedIcon from "@mui/icons-material/RemoveDoneRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import FilterListRoundedIcon from "@mui/icons-material/FilterListRounded";
import ClearRoundedIcon from "@mui/icons-material/ClearRounded";
import { createRoleApi, updateRoleApi } from "../utils/apis/APIs";
import { handleError, handleSuccess } from "../toast";
import { ROLE_PRIVILEGE_GROUPS } from "../pages/systemuser/rolePrivilegesData";

const FastRoleTextField = React.memo(function FastRoleTextField({
  field,
  value,
  formValuesRef,
  onCommit,
  touchedField,
  ...props
}) {
  const [localValue, setLocalValue] = useState(value ?? "");

  useEffect(() => {
    setLocalValue(value ?? "");
  }, [value]);

  const handleLocalChange = (e) => {
    const val = e.target.value;
    setLocalValue(val);
    if (formValuesRef?.current) {
      formValuesRef.current[field] = val;
    }
    if (props.error || (touchedField && val.trim() === "")) {
      onCommit?.(field, val);
    }
  };

  const handleLocalBlur = () => {
    onCommit?.(field, localValue);
  };

  return (
    <TextField
      {...props}
      value={localValue}
      onChange={handleLocalChange}
      onBlur={handleLocalBlur}
    />
  );
});

export default function RoleFormDrawer({
  open,
  onClose,
  mode = "create",
  initialRole = null,
  onSuccess,
  zIndex = 1300,
}) {
  const [formData, setFormData] = useState({ title: "", description: "" });
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [touched, setTouched] = useState({});
  const formValuesRef = useRef({ title: "", description: "" });
  const [submitting, setSubmitting] = useState(false);

  const [privilegeFilterInput, setPrivilegeFilterInput] = useState("");
  const [privilegeFilter, setPrivilegeFilter] = useState("");

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialRole) {
      const initial = {
        title: initialRole.title || "",
        description: initialRole.description || "",
      };
      setFormData(initial);
      formValuesRef.current = { ...initial };
      setSelectedPermissions(Array.isArray(initialRole.permissions) ? initialRole.permissions : []);
    } else {
      const initial = { title: "", description: "" };
      setFormData(initial);
      formValuesRef.current = { ...initial };
      setSelectedPermissions([]);
    }
    setTouched({});
    setPrivilegeFilterInput("");
    setPrivilegeFilter("");
  }, [open, mode, initialRole]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPrivilegeFilter(privilegeFilterInput);
    }, 180);
    return () => clearTimeout(timer);
  }, [privilegeFilterInput]);

  const allPrivilegeIds = useMemo(() => {
    const ids = [];
    ROLE_PRIVILEGE_GROUPS.forEach((group) => {
      group.items.forEach((item) => ids.push(item.id));
    });
    return ids;
  }, []);

  const filteredGroups = useMemo(() => {
    if (!privilegeFilter.trim()) return ROLE_PRIVILEGE_GROUPS;
    const query = privilegeFilter.toLowerCase().trim();
    return ROLE_PRIVILEGE_GROUPS.map((group) => {
      const titleMatches = group.title.toLowerCase().includes(query);
      const matchingItems = group.items.filter((item) =>
        item.label.toLowerCase().includes(query)
      );
      if (titleMatches) return group;
      if (matchingItems.length > 0) {
        return { ...group, items: matchingItems };
      }
      return null;
    }).filter(Boolean);
  }, [privilegeFilter]);

  const commitFieldValue = useCallback((field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const handleTogglePermission = (id) => {
    setSelectedPermissions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleGroupAll = (group) => {
    const groupItemIds = group.items.map((i) => i.id);
    const allSelected = groupItemIds.every((id) => selectedPermissions.includes(id));

    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((id) => !groupItemIds.includes(id)));
    } else {
      setSelectedPermissions((prev) => [
        ...prev,
        ...groupItemIds.filter((id) => !prev.includes(id)),
      ]);
    }
  };

  const computeErrors = (data) => {
    const trimmedTitle = String(data?.title || "").trim();
    return {
      title: !trimmedTitle
        ? "Role title is required"
        : trimmedTitle.length < 2
          ? "Role title must be at least 2 characters"
          : "",
    };
  };

  const errors = computeErrors(formData);

  const handleSaveRole = async () => {
    const latest = { ...formData, ...formValuesRef.current };
    setFormData(latest);
    setTouched({ title: true, description: true });

    const latestErrors = computeErrors(latest);
    const firstError = Object.values(latestErrors).find((err) => Boolean(err));
    if (firstError) {
      handleError(firstError);
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: String(latest.title || "").trim(),
        description: String(latest.description || "").trim(),
        permissions: selectedPermissions,
      };

      if (mode === "create") {
        const res = await createRoleApi(payload);
        if (res && (res.status === 200 || res.status === 201) && res.data?.status === true) {
          handleSuccess("Role created successfully!");
          onClose?.();
          onSuccess?.(res.data?.data, "create");
        } else {
          const msg = res?.response?.data?.message || res?.data?.message || "Failed to create role";
          handleError(msg);
        }
      } else {
        const res = await updateRoleApi(initialRole?.id, payload);
        if (res && res.status === 200 && res.data?.status === true) {
          handleSuccess("Role updated successfully! Click 'Sync' on this role to apply privileges to vendors.");
          onClose?.();
          onSuccess?.(res.data?.data, "edit");
        } else {
          const msg = res?.response?.data?.message || res?.data?.message || "Failed to update role";
          handleError(msg);
        }
      }
    } catch {
      handleError("An error occurred while saving the role");
    } finally {
      setSubmitting(false);
    }
  };

  const renderPrivilegeGroup = (group) => {
    const groupItemIds = group.items.map((i) => i.id);
    const selectedCount = groupItemIds.filter((id) => selectedPermissions.includes(id)).length;
    const isAllSelected = selectedCount === groupItemIds.length && groupItemIds.length > 0;
    const isIndeterminate = selectedCount > 0 && selectedCount < groupItemIds.length;

    return (
      <Paper
        key={group.id}
        elevation={0}
        sx={{
          width: "100%",
          boxSizing: "border-box",
          borderRadius: "14px",
          border: isAllSelected ? "1.5px solid #93c5fd" : "1px solid #e2e8f0",
          backgroundColor: isAllSelected ? "#fbfdff" : "#ffffff",
          overflow: "hidden",
          transition: "all 0.15s ease",
          boxShadow: isAllSelected
            ? "0 4px 14px rgba(37, 99, 235, 0.06)"
            : "0 1px 3px rgba(15, 23, 42, 0.03)",
          "&:hover": {
            borderColor: isAllSelected ? "#60a5fa" : "#cbd5e1",
            boxShadow: "0 4px 12px rgba(15, 23, 42, 0.06)",
          },
          ".admin-dark-mode &": {
            backgroundColor: isAllSelected ? "rgba(37, 99, 235, 0.08)" : "#111827",
            borderColor: isAllSelected ? "#3b82f6" : "#1e293b",
          },
        }}
      >
        <Box
          sx={{
            py: 1.1,
            px: 1.75,
            backgroundColor: isAllSelected ? "#eff6ff" : "#f8fafc",
            borderBottom: isAllSelected ? "1px solid #dbeafe" : "1px solid #f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            ".admin-dark-mode &": {
              backgroundColor: isAllSelected ? "rgba(37, 99, 235, 0.16)" : "#0f172a",
              borderBottomColor: isAllSelected ? "rgba(59, 130, 246, 0.3)" : "#1e293b",
            },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography
              sx={{
                fontWeight: 700,
                fontSize: "13.5px",
                color: isAllSelected ? "#1e40af" : "#1e293b",
                letterSpacing: "-0.01em",
              }}
            >
              {group.title}
            </Typography>
            {selectedCount > 0 && (
              <Chip
                label={`${selectedCount}/${groupItemIds.length}`}
                size="small"
                sx={{
                  height: "20px",
                  fontSize: "11px",
                  fontWeight: 700,
                  backgroundColor: isAllSelected ? "#2563eb" : "#e0e7ff",
                  color: isAllSelected ? "#ffffff" : "#3730a3",
                  borderRadius: "6px",
                }}
              />
            )}
          </Box>

          <Box
            onClick={() => handleToggleGroupAll(group)}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              cursor: "pointer",
              userSelect: "none",
              py: 0.25,
              px: 0.75,
              borderRadius: "6px",
              "&:hover": { backgroundColor: isAllSelected ? "#dbeafe" : "#edf2f7" },
            }}
          >
            <Typography sx={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>
              All
            </Typography>
            <Checkbox
              size="small"
              checked={isAllSelected}
              indeterminate={isIndeterminate}
              sx={{
                p: 0.2,
                color: "#94a3b8",
                "&.Mui-checked": { color: "#2563eb" },
                "&.MuiCheckbox-indeterminate": { color: "#2563eb" },
              }}
            />
          </Box>
        </Box>

        <Box sx={{ p: 1.25, display: "flex", flexDirection: "column", gap: 0.4 }}>
          {group.items.map((item) => {
            const isChecked = selectedPermissions.includes(item.id);
            return (
              <Box
                key={item.id}
                onClick={() => handleTogglePermission(item.id)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.25,
                  py: 0.45,
                  px: 1,
                  borderRadius: "8px",
                  cursor: "pointer",
                  userSelect: "none",
                  backgroundColor: isChecked ? "#f0f7ff" : "transparent",
                  transition: "all 0.1s ease",
                  "&:hover": {
                    backgroundColor: isChecked ? "#e0efff" : "#f8fafc",
                  },
                  ".admin-dark-mode &": {
                    backgroundColor: isChecked ? "rgba(37, 99, 235, 0.16)" : "transparent",
                    "&:hover": {
                      backgroundColor: isChecked ? "rgba(37, 99, 235, 0.24)" : "#1e293b",
                    },
                  },
                }}
              >
                <Checkbox
                  size="small"
                  checked={isChecked}
                  sx={{
                    p: 0.2,
                    color: "#cbd5e1",
                    "&.Mui-checked": { color: "#2563eb" },
                  }}
                />
                <Typography
                  sx={{
                    fontSize: "13px",
                    fontWeight: isChecked ? 600 : 400,
                    color: isChecked ? "#1e40af" : "#334155",
                    lineHeight: 1.35,
                  }}
                >
                  {item.label}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Paper>
    );
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={() => !submitting && onClose?.()}
      sx={{ zIndex }}
      PaperProps={{
        sx: {
          width: { xs: "100%", sm: "92vw", md: "86vw", lg: "78vw", xl: "1260px" },
          maxWidth: "100vw",
          backgroundColor: "#f8fafc",
          display: "flex",
          flexDirection: "column",
          boxShadow: "-8px 0 40px rgba(15, 23, 42, 0.16)",
        },
      }}
    >
      {/* Sticky Drawer Header */}
      <Box
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
          ".admin-dark-mode &": {
            backgroundColor: "#0f172a",
            borderBottomColor: "#1e293b",
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            py: 2,
            px: { xs: 2, sm: 3.5 },
            borderBottom: "1px solid #f1f5f9",
            ".admin-dark-mode &": {
              borderBottomColor: "#1e293b",
            },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "12px",
                backgroundColor: "#eff6ff",
                color: "#2563eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #dbeafe",
                ".admin-dark-mode &": {
                  backgroundColor: "rgba(37, 99, 235, 0.16)",
                  color: "#60a5fa",
                  borderColor: "rgba(59, 130, 246, 0.3)",
                },
              }}
            >
              <AdminPanelSettingsOutlinedIcon sx={{ fontSize: 24 }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: "18px", color: "#0f172a" }}>
                {mode === "create" ? "Create New Role" : `Edit Role: ${initialRole?.title || ""}`}
              </Typography>
              <Typography sx={{ fontSize: "12.5px", color: "#64748b", ".admin-dark-mode &": { color: "#94a3b8 !important" } }}>
                Configure role information and assign granular privileges
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Chip
              icon={<CheckCircleRoundedIcon sx={{ fontSize: "16px !important", color: "#2563eb !important", ".admin-dark-mode &": { color: "#60a5fa !important" } }} />}
              label={`${selectedPermissions.length} Privileges Selected`}
              sx={{
                display: { xs: "none", sm: "flex" },
                backgroundColor: "#eff6ff",
                color: "#1d4ed8",
                fontWeight: 700,
                fontSize: "12.5px",
                borderRadius: "8px",
                border: "1px solid #bfdbfe",
                ".admin-dark-mode &": {
                  backgroundColor: "rgba(37, 99, 235, 0.16)",
                  color: "#60a5fa",
                  borderColor: "rgba(59, 130, 246, 0.3)",
                },
              }}
            />

            <Button
              variant="contained"
              onClick={handleSaveRole}
              disabled={submitting}
              sx={{
                backgroundColor: "#2563eb",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: "13.5px",
                textTransform: "none",
                borderRadius: "10px",
                px: 2.75,
                py: 0.8,
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
                "&:hover": { backgroundColor: "#1d4ed8" },
              }}
            >
              {submitting ? "Saving..." : mode === "create" ? "Save Role" : "Update Role"}
            </Button>

            <IconButton
              size="small"
              onClick={() => onClose?.()}
              disabled={submitting}
              sx={{
                color: "#64748b",
                backgroundColor: "#f1f5f9",
                borderRadius: "10px",
                p: 0.9,
                "&:hover": { backgroundColor: "#e2e8f0", color: "#0f172a" },
              }}
            >
              <CloseRoundedIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Box>
        </Box>

        {/* Form Fields: Role & Descriptions */}
        <Box
          sx={{
            p: { xs: 2, sm: 3 },
            backgroundColor: "#ffffff",
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1.6fr" },
            gap: 2,
            ".admin-dark-mode &": {
              backgroundColor: "#111827",
            },
          }}
        >
          <Box>
            <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#1e293b", mb: 0.75 }}>
              Role Name <span style={{ color: "#ef4444" }}>*</span>
            </Typography>
            <FastRoleTextField
              fullWidth
              size="small"
              field="title"
              placeholder="e.g. POS Access, Store Manager, Web Admin"
              value={formData.title}
              formValuesRef={formValuesRef}
              onCommit={commitFieldValue}
              touchedField={touched.title}
              error={Boolean(touched.title && errors.title)}
              helperText={touched.title && errors.title ? errors.title : ""}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "10px",
                  backgroundColor: "#f8fafc",
                  fontSize: "14px",
                  "& fieldset": { borderColor: "#e2e8f0" },
                  "&:hover fieldset": { borderColor: "#cbd5e1" },
                  "&.Mui-focused": {
                    backgroundColor: "#ffffff",
                    "& fieldset": { borderColor: "#2563eb", borderWidth: "1.5px" },
                  },
                },
              }}
            />
          </Box>

          <Box>
            <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#1e293b", mb: 0.75 }}>
              Description
            </Typography>
            <FastRoleTextField
              fullWidth
              size="small"
              field="description"
              placeholder="Provide a short description of the responsibilities and scope of this role..."
              value={formData.description}
              formValuesRef={formValuesRef}
              onCommit={commitFieldValue}
              touchedField={touched.description}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "10px",
                  backgroundColor: "#f8fafc",
                  fontSize: "14px",
                  "& fieldset": { borderColor: "#e2e8f0" },
                  "&:hover fieldset": { borderColor: "#cbd5e1" },
                  "&.Mui-focused": {
                    backgroundColor: "#ffffff",
                    "& fieldset": { borderColor: "#2563eb", borderWidth: "1.5px" },
                  },
                },
              }}
            />
          </Box>
        </Box>

        {/* Privilege Controls: Search filter & Batch Toggles */}
        <Box
          sx={{
            px: { xs: 2, sm: 3 },
            py: 1.5,
            backgroundColor: "#f1f5f9",
            borderTop: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1.5,
            ".admin-dark-mode &": {
              backgroundColor: "#0f172a",
              borderTopColor: "#1e293b",
            },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flex: { xs: "1 1 100%", sm: "0 1 380px" } }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Filter privileges by keyword (e.g. pos, orders, stock)..."
              value={privilegeFilterInput}
              onChange={(e) => setPrivilegeFilterInput(e.target.value)}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "9px",
                  backgroundColor: "#ffffff",
                  fontSize: "13px",
                  "& fieldset": { borderColor: "#cbd5e1" },
                  "&:hover fieldset": { borderColor: "#94a3b8" },
                  "&.Mui-focused": {
                    "& fieldset": { borderColor: "#2563eb" },
                  },
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <FilterListRoundedIcon sx={{ color: "#64748b", fontSize: 18 }} />
                  </InputAdornment>
                ),
                endAdornment: privilegeFilter ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => {
                        setPrivilegeFilterInput("");
                        setPrivilegeFilter("");
                      }}
                      sx={{ p: 0.5 }}
                    >
                      <ClearRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Button
              size="small"
              startIcon={<DoneAllRoundedIcon sx={{ fontSize: "16px !important" }} />}
              onClick={() => setSelectedPermissions(allPrivilegeIds)}
              sx={{
                textTransform: "none",
                fontSize: "12.5px",
                fontWeight: 600,
                color: "#2563eb",
                backgroundColor: "#ffffff",
                borderRadius: "8px",
                px: 1.75,
                py: 0.6,
                border: "1px solid #bfdbfe",
                "&:hover": { backgroundColor: "#eff6ff", borderColor: "#2563eb" },
                ".admin-dark-mode &": {
                  backgroundColor: "rgba(37, 99, 235, 0.16)",
                  color: "#60a5fa",
                  borderColor: "rgba(59, 130, 246, 0.3)",
                  "&:hover": { backgroundColor: "rgba(37, 99, 235, 0.26)" },
                },
              }}
            >
              Select All ({allPrivilegeIds.length})
            </Button>
            <Button
              size="small"
              startIcon={<RemoveDoneRoundedIcon sx={{ fontSize: "16px !important" }} />}
              onClick={() => setSelectedPermissions([])}
              sx={{
                textTransform: "none",
                fontSize: "12.5px",
                fontWeight: 600,
                color: "#64748b",
                backgroundColor: "#ffffff",
                borderRadius: "8px",
                px: 1.75,
                py: 0.6,
                border: "1px solid #cbd5e1",
                "&:hover": { backgroundColor: "#f8fafc", color: "#0f172a" },
                ".admin-dark-mode &": {
                  backgroundColor: "#1e293b",
                  color: "#cbd5e1",
                  borderColor: "#334155",
                  "&:hover": { backgroundColor: "#334155", color: "#ffffff" },
                },
              }}
            >
              Deselect All
            </Button>
          </Box>
        </Box>
      </Box>

      {/* Drawer Scrollable Body: 3 Columns Grid of Privileges */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          p: { xs: 2, sm: 3 },
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {filteredGroups.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              p: 6,
              textAlign: "center",
              borderRadius: "16px",
              border: "1px dashed #cbd5e1",
              backgroundColor: "#ffffff",
            }}
          >
            <Typography sx={{ fontWeight: 600, fontSize: "15px", color: "#1e293b", mb: 0.5 }}>
              No privileges match "{privilegeFilter}"
            </Typography>
            <Typography sx={{ color: "#64748b", fontSize: "13px", mb: 2 }}>
              Try searching for another keyword or clear the filter.
            </Typography>
            <Button
              size="small"
              variant="outlined"
              onClick={() => {
                setPrivilegeFilterInput("");
                setPrivilegeFilter("");
              }}
              sx={{ textTransform: "none", borderRadius: "8px" }}
            >
              Clear Filter
            </Button>
          </Paper>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(3, minmax(0, 1fr))",
              },
              gap: 2.5,
              width: "100%",
              alignItems: "start",
              boxSizing: "border-box",
            }}
          >
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, width: "100%" }}>
              {filteredGroups.filter((g) => g.column === 1).map(renderPrivilegeGroup)}
            </Box>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, width: "100%" }}>
              {filteredGroups.filter((g) => g.column === 2).map(renderPrivilegeGroup)}
            </Box>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, width: "100%" }}>
              {filteredGroups.filter((g) => g.column === 3).map(renderPrivilegeGroup)}
            </Box>
          </Box>
        )}
      </Box>

      {/* Drawer Sticky Footer Bar */}
      <Box
        sx={{
          position: "sticky",
          bottom: 0,
          zIndex: 10,
          backgroundColor: "#ffffff",
          borderTop: "1px solid #e2e8f0",
          py: 2,
          px: { xs: 2, sm: 3.5 },
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow: "0 -4px 16px rgba(15, 23, 42, 0.05)",
          ".admin-dark-mode &": {
            backgroundColor: "#0f172a",
            borderTopColor: "#1e293b",
          },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography sx={{ fontSize: "13px", color: "#64748b", fontWeight: 500, ".admin-dark-mode &": { color: "#94a3b8 !important" } }}>
            <strong style={{ color: "inherit", fontWeight: 700 }}>{selectedPermissions.length}</strong> of{" "}
            {allPrivilegeIds.length} privileges assigned
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Button
            onClick={() => onClose?.()}
            disabled={submitting}
            sx={{
              color: "#64748b",
              fontWeight: 600,
              fontSize: "13.5px",
              textTransform: "none",
              borderRadius: "10px",
              px: 2.5,
              py: 0.8,
              "&:hover": { backgroundColor: "#f1f5f9", color: "#0f172a" },
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveRole}
            disabled={submitting}
            sx={{
              backgroundColor: "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "13.5px",
              textTransform: "none",
              borderRadius: "10px",
              px: 3.5,
              py: 0.85,
              boxShadow: "0 4px 12px rgba(37, 99, 235, 0.25)",
              "&:hover": { backgroundColor: "#1d4ed8" },
            }}
          >
            {submitting ? "Saving..." : mode === "create" ? "Save Role" : "Update Role"}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}
