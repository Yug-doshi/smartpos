/**
 * Employee Controller
 * CRUD operations for employee management.
 * Creating an employee also creates/links a User account.
 */
const Employee = require('../models/Employee');
const User = require('../models/User');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 * @desc    Get all employees with pagination
 * @route   GET /api/employees
 * @access  Private (super_admin, business_owner, store_manager)
 */
const getEmployees = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }
    if (req.query.department) {
      filter.department = { $regex: req.query.department, $options: 'i' };
    }

    const [employees, total] = await Promise.all([
      Employee.find(filter)
        .populate('user', 'name email role avatar isActive')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Employee.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: employees.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: employees,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single employee by ID
 * @route   GET /api/employees/:id
 * @access  Private (super_admin, business_owner, store_manager)
 */
const getEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id).populate(
      'user',
      'name email role avatar phone isActive'
    );

    if (!employee) {
      return next(new ErrorResponse('Employee not found', 404));
    }

    res.status(200).json({
      success: true,
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new employee (also creates a User account)
 * @route   POST /api/employees
 * @access  Private (super_admin, business_owner)
 */
const createEmployee = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      employeeId,
      department,
      designation,
      salary,
      joiningDate,
      phone,
      address,
    } = req.body;

    // Validate required fields
    if (!name || !email || !password || !employeeId) {
      return next(
        new ErrorResponse('Please provide name, email, password, and employeeId', 400)
      );
    }

    // Check if user already exists with this email
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new ErrorResponse('A user with this email already exists', 400));
    }

    // Check if employeeId already exists
    const existingEmployee = await Employee.findOne({ employeeId });
    if (existingEmployee) {
      return next(new ErrorResponse('An employee with this ID already exists', 400));
    }

    // Create the User account first
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'cashier',
      phone,
    });

    // Create the Employee record linked to the User
    const employee = await Employee.create({
      user: user._id,
      employeeId,
      department,
      designation,
      salary,
      joiningDate,
      phone,
      address,
    });

    // Populate user for the response
    await employee.populate('user', 'name email role avatar');

    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an employee
 * @route   PUT /api/employees/:id
 * @access  Private (super_admin, business_owner)
 */
const updateEmployee = async (req, res, next) => {
  try {
    let employee = await Employee.findById(req.params.id);

    if (!employee) {
      return next(new ErrorResponse('Employee not found', 404));
    }

    const {
      department,
      designation,
      salary,
      joiningDate,
      phone,
      address,
      isActive,
      role, // Optional: update the user's role
      name, // Optional: update the user's name
    } = req.body;

    // Build the employee update object
    const employeeUpdate = {};
    if (department !== undefined) employeeUpdate.department = department;
    if (designation !== undefined) employeeUpdate.designation = designation;
    if (salary !== undefined) employeeUpdate.salary = salary;
    if (joiningDate !== undefined) employeeUpdate.joiningDate = joiningDate;
    if (phone !== undefined) employeeUpdate.phone = phone;
    if (address !== undefined) employeeUpdate.address = address;
    if (isActive !== undefined) employeeUpdate.isActive = isActive;

    // Update the employee record
    employee = await Employee.findByIdAndUpdate(req.params.id, employeeUpdate, {
      new: true,
      runValidators: true,
    }).populate('user', 'name email role avatar');

    // Optionally update the linked User account's role or name
    if (role || name) {
      const userUpdate = {};
      if (role) userUpdate.role = role;
      if (name) userUpdate.name = name;
      await User.findByIdAndUpdate(employee.user._id, userUpdate, {
        runValidators: true,
      });
      // Re-populate to get the updated user data
      await employee.populate('user', 'name email role avatar');
    }

    res.status(200).json({
      success: true,
      message: 'Employee updated successfully',
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete (soft delete) an employee
 * @route   DELETE /api/employees/:id
 * @access  Private (super_admin, business_owner)
 */
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return next(new ErrorResponse('Employee not found', 404));
    }

    // Soft delete: deactivate the employee and the linked user
    employee.isActive = false;
    await employee.save();

    // Also deactivate the linked user account
    await User.findByIdAndUpdate(employee.user, { isActive: false });

    res.status(200).json({
      success: true,
      message: 'Employee deactivated successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
