import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Typography } from "@mui/material";

const NotFoundPage = () => (
  <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", textAlign: "center", p: 3 }}>
    <Box>
      <Typography variant="h2" sx={{ fontWeight: 800 }} color="primary">
        404
      </Typography>
      <Typography variant="h6" gutterBottom>
        This page does not exist.
      </Typography>
      <Button component={RouterLink} to="/employees" variant="contained" sx={{ mt: 2 }}>
        Go to employees
      </Button>
    </Box>
  </Box>
);

export default NotFoundPage;
