import { useEffect, useState } from 'react';
import { FiEdit2, FiPlus, FiTrash2, FiUserCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';

import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import employeeService from '../../services/employeeService';
import { USER_ROLE_OPTIONS } from '../../lib/constants';
import { formatDate, formatCurrency, formatRole, getStatusVariant } from '../../lib/formatters';

const emptyEmployee = {
  name: '',
  email: '',
  password: '',
  role: 'cashier',
  employeeId: '',
  department: '',
  designation: '',
  salary: '',
  joiningDate: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  pincode: '',
  isActive: true,
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [form, setForm] = useState(emptyEmployee);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const response = await employeeService.getEmployees({ page, limit: 8 });
      setEmployees(response.data?.data || []);
      setTotalPages(response.data?.totalPages || 1);
      setTotal(response.data?.total || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load employees.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [page]);

  const openCreateModal = () => {
    setEditingEmployee(null);
    setForm(emptyEmployee);
    setModalOpen(true);
  };

  const openEditModal = (employee) => {
    setEditingEmployee(employee);
    setForm({
      name: employee.user?.name || '',
      email: employee.user?.email || '',
      password: '',
      role: employee.user?.role || 'cashier',
      employeeId: employee.employeeId || '',
      department: employee.department || '',
      designation: employee.designation || '',
      salary: employee.salary ?? '',
      joiningDate: employee.joiningDate ? employee.joiningDate.slice(0, 10) : '',
      phone: employee.phone || employee.user?.phone || '',
      street: employee.address?.street || '',
      city: employee.address?.city || '',
      state: employee.address?.state || '',
      pincode: employee.address?.pincode || '',
      isActive: employee.isActive !== false,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingEmployee(null);
    setForm(emptyEmployee);
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name || !form.role || !form.employeeId) {
      toast.error('Name, role, and employee ID are required.');
      return;
    }

    const address = {
      street: form.street,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
    };

    try {
      if (editingEmployee) {
        await employeeService.updateEmployee(editingEmployee._id, {
          name: form.name,
          role: form.role,
          department: form.department,
          designation: form.designation,
          salary: form.salary || undefined,
          joiningDate: form.joiningDate || undefined,
          phone: form.phone,
          address,
          isActive: form.isActive,
        });
        toast.success('Employee updated.');
      } else {
        if (!form.email || !form.password) {
          toast.error('Email and password are required for new employees.');
          return;
        }

        await employeeService.createEmployee({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          employeeId: form.employeeId,
          department: form.department,
          designation: form.designation,
          salary: form.salary || undefined,
          joiningDate: form.joiningDate || undefined,
          phone: form.phone,
          address,
        });
        toast.success('Employee created.');
      }

      closeModal();
      fetchEmployees();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save employee.');
    }
  };

  const handleDeactivate = async (employee) => {
    if (!window.confirm(`Deactivate ${employee.user?.name || employee.employeeId}?`)) return;

    try {
      await employeeService.deleteEmployee(employee._id);
      toast.success('Employee deactivated.');
      fetchEmployees();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to deactivate employee.');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Employee',
      render: (row) => (
        <div>
          <p className="font-medium text-surface-900 dark:text-white">{row.user?.name}</p>
          <p className="text-xs text-surface-500 dark:text-surface-400">{row.employeeId}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => <Badge variant="info">{formatRole(row.user?.role || '')}</Badge>,
    },
    {
      key: 'designation',
      label: 'Designation',
      render: (row) => row.designation || '--',
    },
    {
      key: 'salary',
      label: 'Salary',
      render: (row) => (row.salary ? formatCurrency(row.salary) : '--'),
    },
    {
      key: 'joiningDate',
      label: 'Joined',
      render: (row) => formatDate(row.joiningDate),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge variant={getStatusVariant(row.isActive ? 'active' : 'inactive')}>
          {row.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button className="btn-outline px-3 py-2" onClick={() => openEditModal(row)} type="button">
            <FiEdit2 className="h-4 w-4" />
          </button>
          <button className="btn-danger px-3 py-2" onClick={() => handleDeactivate(row)} type="button">
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        subtitle="Manage store users, job roles, access, and employment details from a single panel."
      >
        <button className="btn-primary" onClick={openCreateModal} type="button">
          <FiPlus className="h-4 w-4" />
          Add employee
        </button>
      </PageHeader>

      <section className="card p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300">
            <FiUserCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm text-surface-500 dark:text-surface-400">Active team roster</p>
            <p className="text-2xl font-semibold text-surface-900 dark:text-white">{total}</p>
          </div>
        </div>
      </section>

      <DataTable
        columns={columns}
        data={employees}
        loading={loading}
        pagination={{ page, totalPages, total }}
        onPageChange={setPage}
        emptyMessage="No employees found"
      />

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        size="lg"
        title={editingEmployee ? 'Edit employee' : 'Create employee'}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Name</span>
              <input className="input" name="name" value={form.name} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Employee ID</span>
              <input className="input" disabled={Boolean(editingEmployee)} name="employeeId" value={form.employeeId} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Email</span>
              <input className="input" disabled={Boolean(editingEmployee)} name="email" type="email" value={form.email} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Role</span>
              <select className="input" name="role" value={form.role} onChange={handleChange}>
                {USER_ROLE_OPTIONS.filter((role) => role.value !== 'super_admin').map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {!editingEmployee && (
              <label className="block md:col-span-2">
                <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Temporary password</span>
                <input className="input" name="password" type="password" value={form.password} onChange={handleChange} />
              </label>
            )}
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Department</span>
              <input className="input" name="department" value={form.department} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Designation</span>
              <input className="input" name="designation" value={form.designation} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Salary</span>
              <input className="input" name="salary" step="0.01" type="number" value={form.salary} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Joining date</span>
              <input className="input" name="joiningDate" type="date" value={form.joiningDate} onChange={handleChange} />
            </label>
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Phone</span>
              <input className="input" name="phone" value={form.phone} onChange={handleChange} />
            </label>
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Street</span>
              <input className="input" name="street" value={form.street} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">City</span>
              <input className="input" name="city" value={form.city} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">State</span>
              <input className="input" name="state" value={form.state} onChange={handleChange} />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">Pincode</span>
              <input className="input" name="pincode" value={form.pincode} onChange={handleChange} />
            </label>
          </div>

          {editingEmployee && (
            <label className="flex items-center gap-3 rounded-2xl border border-surface-200 px-4 py-3 dark:border-surface-700">
              <input checked={form.isActive} name="isActive" type="checkbox" onChange={handleChange} />
              <span className="text-sm text-surface-700 dark:text-surface-300">Employee is active</span>
            </label>
          )}

          <div className="flex justify-end gap-3">
            <button className="btn-outline" onClick={closeModal} type="button">
              Cancel
            </button>
            <button className="btn-primary" type="submit">
              {editingEmployee ? 'Update employee' : 'Create employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
