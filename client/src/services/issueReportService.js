import api from './api';

export const submitIssueReport = async (reportData) => {
  const response = await api.post('/issue-reports', reportData);
  return response.data;
};

export const getMyIssueReports = async () => {
  const response = await api.get('/issue-reports');
  return response.data.data?.reports || [];
};

export const getAdminIssueReports = async (params = {}) => {
  const response = await api.get('/issue-reports/admin', { params });
  return response.data.data;
};

export const updateAdminIssueReport = async (reportId, updateData) => {
  const response = await api.patch(`/issue-reports/admin/${reportId}`, updateData);
  return response.data.data?.report;
};
