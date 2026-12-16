import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { seekerApi, type EducationInput, type ProfileInput, type ResumeInput, type ResumeUpload, type SkillInput } from '../../services/seeker-api';

export const seekerKeys = {
  profile: ['seeker', 'profile'] as const,
  byId: (id: string) => ['seeker', 'byId', id] as const,
};

export const useSeekerProfile = () => useQuery({ queryKey: seekerKeys.profile, queryFn: seekerApi.profile });
export const useSeekerById = (id: string | undefined) =>
  useQuery({ queryKey: seekerKeys.byId(id ?? ''), queryFn: () => seekerApi.byId(id!), enabled: Boolean(id) });

/** Semua mutasi profil me-refresh profil dari server (sumber kebenaran). */
function useProfileMutation<TVars>(fn: (v: TVars) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: seekerKeys.profile }) });
}

export const useUpdateProfile = () => useProfileMutation((v: ProfileInput) => seekerApi.updateProfile(v));
export const useSaveEducation = () =>
  useProfileMutation(({ id, input }: { id?: string; input: EducationInput }) => (id ? seekerApi.updateEducation(id, input) : seekerApi.addEducation(input)));
export const useRemoveEducation = () => useProfileMutation((id: string) => seekerApi.removeEducation(id));
export const useAddSkill = () => useProfileMutation((v: SkillInput) => seekerApi.addSkill(v));
export const useRemoveSkill = () => useProfileMutation((id: string) => seekerApi.removeSkill(id));
export const useAddResume = () => useProfileMutation((v: ResumeInput) => seekerApi.addResume(v));
export const useUploadResume = () => useProfileMutation((v: ResumeUpload) => seekerApi.uploadResume(v));
export const useRemoveResume = () => useProfileMutation((id: string) => seekerApi.removeResume(id));
