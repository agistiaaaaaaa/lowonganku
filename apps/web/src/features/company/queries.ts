import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { companyApi, type CompanyInput } from '../../services/company-api';

export const companyKeys = { profile: ['company', 'profile'] as const };

export const useCompanyProfile = () => useQuery({ queryKey: companyKeys.profile, queryFn: companyApi.profile });

export function useUpdateCompany() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: CompanyInput) => companyApi.update(v), onSuccess: () => qc.invalidateQueries({ queryKey: companyKeys.profile }) });
}
