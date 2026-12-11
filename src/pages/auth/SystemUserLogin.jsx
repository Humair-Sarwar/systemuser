import React from "react";
import {
  Box,
  Button,
  Typography,
  Container,
  Paper,
  InputAdornment,
  Chip,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import SecurityOutlinedIcon from "@mui/icons-material/SecurityOutlined";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { useFormik } from "formik";
import * as yup from "yup";
import TextFieldCommon from "../../components/TextFieldCommon";
import PassHideShow from "../../components/PassHideShow";
import { systemUserLoginApi } from "../../utils/apis/APIs";
import { handleError, handleSuccess } from "../../toast";

const SystemUserLogin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(false);

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: yup.object({
      email: yup
        .string()
        .email("Enter a valid email address")
        .required("Email address is required"),
      password: yup
        .string()
        .min(5, "Password must be at least 5 characters")
        .required("Password is required"),
    }),
    onSubmit: async (values) => {
      try {
        setLoading(true);
        const res = await systemUserLoginApi({
          email: values.email,
          password: values.password,
        });

        if (res && (res.status === 200 || res.data?.status === true)) {
          const data = res.data;
          handleSuccess("System User logged in successfully!");
          localStorage.setItem("token", data.token);
          localStorage.setItem("user_id", data.user?.id);
          localStorage.setItem("user_type", data.user?.user_type);
          navigate("/systermuser/dashboard");
        } else {
          const msg =
            res?.response?.data?.message ||
            res?.data?.message ||
            "Invalid email or password";
          handleError(msg);
        }
      } catch {
        handleError("Unable to login. Please try again.");
      } finally {
        setLoading(false);
      }
    },
  });

  const inputSx = {
    "& .MuiOutlinedInput-root": {
      backgroundColor: "#f8fafc",
      borderRadius: "12px",
      transition: "all 0.2s ease",
      "& fieldset": { borderColor: "#e2e8f0" },
      "&:hover fieldset": { borderColor: "#cbd5e1" },
      "&.Mui-focused": {
        backgroundColor: "#ffffff",
        boxShadow: "0 0 0 3px rgba(37, 99, 235, 0.12)",
        "& fieldset": { borderColor: "#2563eb", borderWidth: "1.5px" },
      },
      "& input:-webkit-autofill": {
        WebkitBoxShadow: "0 0 0 100px #f8fafc inset",
        WebkitTextFillColor: "#0f172a",
        borderRadius: "12px",
      },
      "&.Mui-focused input:-webkit-autofill": {
        WebkitBoxShadow: "0 0 0 100px #ffffff inset",
      },
    },
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#f1f5f9",
        backgroundImage: `
          radial-gradient(at 10% 10%, rgba(37, 99, 235, 0.10) 0px, transparent 45%),
          radial-gradient(at 90% 90%, rgba(15, 23, 42, 0.08) 0px, transparent 50%)
        `,
        py: { xs: 3, md: 5 },
        px: 2,
      }}
    >
      <Container maxWidth="md" sx={{ position: "relative", zIndex: 1, maxWidth: "920px !important" }}>
        <Paper
          elevation={0}
          sx={{
            borderRadius: "24px",
            overflow: "hidden",
            backgroundColor: "#ffffff",
            border: "1px solid rgba(226, 232, 240, 0.9)",
            boxShadow: "0 24px 60px -15px rgba(15, 23, 42, 0.14), 0 8px 24px -8px rgba(15, 23, 42, 0.06)",
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1.05fr 1fr" },
          }}
        >
          {/* Left Dark Brand Panel */}
          <Box
            sx={{
              display: { xs: "none", md: "flex" },
              flexDirection: "column",
              justifyContent: "space-between",
              p: 4.5,
              color: "#ffffff",
              position: "relative",
              overflow: "hidden",
              background: "linear-gradient(155deg, #0f172a 0%, #1e293b 55%, #172554 100%)",
            }}
          >
            {/* Subtle decorative glow */}
            <Box
              sx={{
                position: "absolute",
                top: "-80px",
                right: "-80px",
                width: 240,
                height: 240,
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(37, 99, 235, 0.35) 0%, transparent 70%)",
                pointerEvents: "none",
              }}
            />

            {/* Top Brand */}
            <Box sx={{ position: "relative", zIndex: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 4 }}>
                <Box
                  sx={{
                    width: 38,
                    height: 38,
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 6px 16px rgba(37, 99, 235, 0.35)",
                  }}
                >
                  <AdminPanelSettingsIcon sx={{ fontSize: 22, color: "#ffffff" }} />
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: "17px", letterSpacing: "-0.01em", lineHeight: 1.1 }}>
                    System Console
                  </Typography>
                  <Typography sx={{ fontSize: "11px", color: "#94a3b8", fontWeight: 500 }}>
                    Central Administration
                  </Typography>
                </Box>
              </Box>

              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: "24px",
                  lineHeight: 1.28,
                  letterSpacing: "-0.02em",
                  mb: 1.5,
                }}
              >
                Central Control for Your Entire Commerce Platform
              </Typography>
              <Typography sx={{ fontSize: "13px", color: "#cbd5e1", lineHeight: 1.6, mb: 3.5 }}>
                Manage vendors, business groups, user access, locations, and system backups from one unified console.
              </Typography>

              {/* Feature Highlights */}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
                {[
                  {
                    icon: <StorefrontOutlinedIcon sx={{ fontSize: 18, color: "#60a5fa" }} />,
                    title: "Businesses & Vendors",
                    desc: "Monitor branches, owners, and storefront activity",
                  },
                  {
                    icon: <SecurityOutlinedIcon sx={{ fontSize: 18, color: "#60a5fa" }} />,
                    title: "Roles & Permissions",
                    desc: "Granular access control for system operators",
                  },
                  {
                    icon: <StorageOutlinedIcon sx={{ fontSize: 18, color: "#60a5fa" }} />,
                    title: "Database Backups",
                    desc: "Automated snapshots and safe recovery tools",
                  },
                ].map((item) => (
                  <Box key={item.title} sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: "10px",
                        bgcolor: "rgba(255, 255, 255, 0.08)",
                        border: "1px solid rgba(255, 255, 255, 0.12)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {item.icon}
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: "13px", fontWeight: 600, color: "#f8fafc", lineHeight: 1.2 }}>
                        {item.title}
                      </Typography>
                      <Typography sx={{ fontSize: "11.5px", color: "#94a3b8", mt: 0.25 }}>
                        {item.desc}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Bottom Security Note */}
            <Box
              sx={{
                position: "relative",
                zIndex: 1,
                pt: 2.5,
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <VerifiedUserOutlinedIcon sx={{ fontSize: 16, color: "#34d399" }} />
              <Typography sx={{ fontSize: "11.5px", color: "#cbd5e1", fontWeight: 500 }}>
                Encrypted Console Session · System Portal
              </Typography>
            </Box>
          </Box>

          {/* Right Form Panel */}
          <Box sx={{ p: { xs: 3.5, sm: 4.5 }, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <Box sx={{ mb: 3 }}>
              <Chip
                icon={<VerifiedUserOutlinedIcon sx={{ fontSize: "14px !important", color: "#2563eb !important" }} />}
                label="System Administrator Access"
                size="small"
                sx={{
                  backgroundColor: "#eff6ff",
                  color: "#1e40af",
                  fontWeight: 600,
                  fontSize: "11px",
                  borderRadius: "20px",
                  height: 24,
                  border: "1px solid #dbeafe",
                  mb: 1.5,
                }}
              />

              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  fontSize: { xs: "22px", sm: "24px" },
                  color: "#0f172a",
                  letterSpacing: "-0.02em",
                }}
              >
                System User Login
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: "#64748b",
                  mt: 0.5,
                  fontSize: "13px",
                  lineHeight: 1.5,
                }}
              >
                Sign in with your administrator credentials to continue
              </Typography>
            </Box>

            <form onSubmit={formik.handleSubmit}>
              <Box sx={{ mb: 2.25 }}>
                <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#1e293b", mb: 0.75 }}>
                  Email Address
                </Typography>
                <TextFieldCommon
                  fullWidth
                  name="email"
                  placeholder="admin@system.com"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.email && Boolean(formik.errors.email)}
                  errormessage={formik.touched.email && formik.errors.email}
                  sx={inputSx}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <MailOutlineIcon sx={{ color: "#94a3b8", fontSize: 19 }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>

              <Box sx={{ mb: 3 }}>
                <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#1e293b", mb: 0.75 }}>
                  Password
                </Typography>
                <PassHideShow
                  fullWidth
                  name="password"
                  placeholder="Enter your password"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.password && Boolean(formik.errors.password)}
                  errormessage={formik.touched.password && formik.errors.password}
                  sx={inputSx}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlinedIcon sx={{ color: "#94a3b8", fontSize: 19 }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Box>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                endIcon={!loading && <ArrowForwardRoundedIcon sx={{ fontSize: "18px !important" }} />}
                sx={{
                  py: 1.35,
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 600,
                  textTransform: "none",
                  letterSpacing: "-0.01em",
                  boxShadow: "0 10px 20px -5px rgba(37, 99, 235, 0.38)",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    background: "linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%)",
                    boxShadow: "0 14px 24px -5px rgba(37, 99, 235, 0.45)",
                    transform: "translateY(-1px)",
                  },
                  "&:active": {
                    transform: "translateY(0px)",
                  },
                }}
              >
                {loading ? "Authenticating..." : "Sign In to System"}
              </Button>
            </form>

            <Box
              sx={{
                mt: 3,
                pt: 2,
                borderTop: "1px solid #f1f5f9",
                textAlign: "center",
              }}
            >
              <Typography sx={{ color: "#94a3b8", fontSize: "11.5px", fontWeight: 500 }}>
                Authorized system operators only
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default SystemUserLogin;
