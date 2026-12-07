
const mongoose = require("mongoose");
const Employee = require("../models/Employee");
const logger = require("../config/logger");
const {
  UPLOAD_URL_PREFIX,
  escapeRegex,
  hasValidImageSignature,
  removeUploadedFile,
} = require("../utils/fileUtils");

const ALLOWED_EMPLOYEE_FIELDS = [
  "first_name",
  "last_name",
  "email",
  "position",
  "salary",
  "date_of_joining",
  "department",
];

// Centralized employee-controller error handling.
const sendEmployeeError = (res, error, operation) => {
  if (error.name === "ValidationError") {
    logger.warn("Employee validation failed", {
      operation,
      status: 400,
    });

    return res.status(400).json({
      message: "Validation failed",
      errors: Object.values(error.errors).map(
        (item) => item.message
      ),
    });
  }

  if (error.name === "CastError") {
    logger.warn("Invalid employee field value", {
      operation,
      status: 400,
    });

    return res.status(400).json({
      message: "Invalid field value",
    });
  }

  logger.error("Employee operation failed", {
    operation,
    error: error.message,
    status: 500,
  });

  return res.status(500).json({
    message: "Internal server error",
  });
};

// GET /api/v1/emp/employees
// Return only employees owned by the authenticated user.
const listEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({
      user: req.user.id,
    }).sort({ created_at: -1 });

    logger.info("Employee list retrieved", {
      userId: req.user.id,
      count: employees.length,
      status: 200,
    });

    return res.status(200).json(employees);
  } catch (error) {
    return sendEmployeeError(res, error, "List employees");
  }
};

// GET /api/v1/emp/employees/search?department=...&position=...
// Case-insensitive, partial match. The owner filter is always applied, so a
// user can only ever search their own employees.
const searchEmployees = async (req, res) => {
  try {
    const department =
      typeof req.query.department === "string"
        ? req.query.department.trim()
        : "";

    const position =
      typeof req.query.position === "string"
        ? req.query.position.trim()
        : "";

    const filter = { user: req.user.id };

    if (department) {
      filter.department = { $regex: escapeRegex(department), $options: "i" };
    }

    if (position) {
      filter.position = { $regex: escapeRegex(position), $options: "i" };
    }

    const employees = await Employee.find(filter).sort({ created_at: -1 });

    logger.info("Employee search completed", {
      userId: req.user.id,
      department: department || undefined,
      position: position || undefined,
      count: employees.length,
      status: 200,
    });

    return res.status(200).json(employees);
  } catch (error) {
    return sendEmployeeError(res, error, "Search employees");
  }
};

// POST /api/v1/emp/employees
// Assign ownership using the authenticated user's identity.
const createEmployee = async (req, res) => {
  try {
    const employeeData = {};

    for (const field of ALLOWED_EMPLOYEE_FIELDS) {
      if (
        Object.prototype.hasOwnProperty.call(req.body, field)
      ) {
        employeeData[field] = req.body[field];
      }
    }

    const employee = new Employee({
      ...employeeData,
      user: req.user.id,
    });

    await employee.save();

    logger.info("Employee created", {
      userId: req.user.id,
      employeeId: employee._id.toString(),
      status: 201,
    });

    return res.status(201).json(employee);
  } catch (error) {
    return sendEmployeeError(res, error, "Create employee");
  }
};

// GET /api/v1/emp/employees/:eid
const getEmployee = async (req, res) => {
  try {
    const { eid } = req.params;

    if (!mongoose.isValidObjectId(eid)) {
      logger.warn("Invalid employee ID", {
        operation: "Get employee",
        userId: req.user.id,
        status: 400,
      });

      return res.status(400).json({
        message: "Invalid employee ID",
      });
    }

    const employee = await Employee.findOne({
      _id: eid,
      user: req.user.id,
    });

    if (!employee) {
      logger.warn("Employee not found for authenticated user", {
        operation: "Get employee",
        userId: req.user.id,
        employeeId: eid,
        status: 404,
      });

      return res.status(404).json({
        message: "Employee not found",
      });
    }

    logger.info("Employee retrieved", {
      userId: req.user.id,
      employeeId: employee._id.toString(),
      status: 200,
    });

    return res.status(200).json(employee);
  } catch (error) {
    return sendEmployeeError(res, error, "Get employee");
  }
};

// PUT /api/v1/emp/employees/:eid
const updateEmployee = async (req, res) => {
  try {
    const { eid } = req.params;

    if (!mongoose.isValidObjectId(eid)) {
      logger.warn("Invalid employee ID", {
        operation: "Update employee",
        userId: req.user.id,
        status: 400,
      });

      return res.status(400).json({
        message: "Invalid employee ID",
      });
    }

    const updates = {};

    for (const field of ALLOWED_EMPLOYEE_FIELDS) {
      if (
        Object.prototype.hasOwnProperty.call(req.body, field)
      ) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      logger.warn("Employee update validation failed", {
        userId: req.user.id,
        employeeId: eid,
        reason: "No permitted fields supplied",
        status: 400,
      });

      return res.status(400).json({
        message: "No valid employee fields provided for update",
      });
    }

    const employee = await Employee.findOneAndUpdate(
      {
        _id: eid,
        user: req.user.id,
      },
      {
        $set: updates,
      },
      {
        returnDocument: "after", // return the updated document
        runValidators: true,
      }
    );

    if (!employee) {
      logger.warn("Employee not found for authenticated user", {
        operation: "Update employee",
        userId: req.user.id,
        employeeId: eid,
        status: 404,
      });

      return res.status(404).json({
        message: "Employee not found",
      });
    }

    logger.info("Employee updated", {
      userId: req.user.id,
      employeeId: employee._id.toString(),
      status: 200,
    });

    return res.status(200).json(employee);
  } catch (error) {
    return sendEmployeeError(res, error, "Update employee");
  }
};

// DELETE /api/v1/emp/employees?eid=xxx
const deleteEmployee = async (req, res) => {
  try {
    const { eid } = req.query;

    if (
      typeof eid !== "string" ||
      !mongoose.isValidObjectId(eid)
    ) {
      logger.warn("Invalid employee ID", {
        operation: "Delete employee",
        userId: req.user.id,
        status: 400,
      });

      return res.status(400).json({
        message: "A valid employee ID is required",
      });
    }

    const employee = await Employee.findOneAndDelete({
      _id: eid,
      user: req.user.id,
    });

    if (!employee) {
      logger.warn("Employee not found for authenticated user", {
        operation: "Delete employee",
        userId: req.user.id,
        employeeId: eid,
        status: 404,
      });

      return res.status(404).json({
        message: "Employee not found",
      });
    }

    // Remove the employee's picture from disk as well.
    await removeUploadedFile(employee.profile_picture);

    logger.info("Employee deleted", {
      userId: req.user.id,
      employeeId: eid,
      status: 204,
    });

    return res.status(204).send();
  } catch (error) {
    return sendEmployeeError(res, error, "Delete employee");
  }
};

// Middleware: load the employee only if it belongs to the logged-in user.
// Runs before Multer, so files are never written for someone else's record.
const requireOwnedEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({
      _id: req.params.eid,
      user: req.user.id,
    });

    if (!employee) {
      logger.warn("Employee not found for authenticated user", {
        operation: "Profile picture",
        userId: req.user.id,
        employeeId: req.params.eid,
        status: 404,
      });

      return res.status(404).json({
        message: "Employee not found",
      });
    }

    req.employee = employee;
    return next();
  } catch (error) {
    return sendEmployeeError(res, error, "Profile picture");
  }
};

// POST /api/v1/emp/employees/:eid/picture
const uploadEmployeePicture = async (req, res) => {
  if (!req.file) {
    logger.warn("Upload rejected: no file", {
      userId: req.user.id,
      status: 400,
    });

    return res.status(400).json({
      message: "Choose an image to upload in the 'profile_picture' field",
    });
  }

  try {
    // The browser-supplied MIME type can be faked: check the real bytes.
    if (!(await hasValidImageSignature(req.file.path))) {
      await removeUploadedFile(req.file.path);

      logger.warn("Upload rejected: file content is not an image", {
        userId: req.user.id,
        status: 400,
      });

      return res.status(400).json({
        message: "The file is not a valid JPEG, PNG or WEBP image",
      });
    }

    const employee = req.employee;
    const previousPicture = employee.profile_picture;

    employee.profile_picture = `${UPLOAD_URL_PREFIX}${req.file.filename}`;
    await employee.save();

    // Delete the old file only after the new one is saved.
    if (previousPicture) {
      await removeUploadedFile(previousPicture);
    }

    logger.info("Employee profile picture uploaded", {
      userId: req.user.id,
      employeeId: employee._id.toString(),
      size: req.file.size,
      status: 200,
    });

    return res.status(200).json(employee);
  } catch (error) {
    await removeUploadedFile(req.file.path);
    return sendEmployeeError(res, error, "Upload profile picture");
  }
};

// DELETE /api/v1/emp/employees/:eid/picture
const deleteEmployeePicture = async (req, res) => {
  try {
    const employee = req.employee;
    const previousPicture = employee.profile_picture;

    employee.profile_picture = null;
    await employee.save();
    await removeUploadedFile(previousPicture);

    logger.info("Employee profile picture removed", {
      userId: req.user.id,
      employeeId: employee._id.toString(),
      status: 200,
    });

    return res.status(200).json(employee);
  } catch (error) {
    return sendEmployeeError(res, error, "Remove profile picture");
  }
};

module.exports = {
  listEmployees,
  searchEmployees,
  createEmployee,
  getEmployee,
  updateEmployee,
  deleteEmployee,
  requireOwnedEmployee,
  uploadEmployeePicture,
  deleteEmployeePicture,
};
