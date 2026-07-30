export const formatCurrency = (value = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export const formatNumber = (value = 0) =>
  new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatDate = (value) => {
  if (!value) return '--';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '--';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatRole = (role = '') =>
  role
    .split('_')
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');

export const getStatusVariant = (value = '') => {
  const status = value.toLowerCase();

  if (['completed', 'active', 'cash', 'paid', 'stock_in'].includes(status)) {
    return 'success';
  }

  if (['pending', 'warning', 'upi'].includes(status)) {
    return 'warning';
  }

  if (['cancelled', 'refunded', 'inactive', 'stock_out'].includes(status)) {
    return 'danger';
  }

  return 'info';
};
