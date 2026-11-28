import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { clearToken, setToken } from "../lib/session";

export function useMe() {
  return useQuery(orpc.auth.me.queryOptions());
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.auth.login.mutationOptions(),
    onSuccess: (res) => {
      setToken(res.token);
      qc.setQueryData(orpc.auth.me.queryKey(), res.user);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.auth.logout.mutationOptions(),
    onSettled: () => {
      clearToken();
      // Set "me" to null on the live query first so the mounted route guard re-renders and redirects.
      qc.setQueryData(orpc.auth.me.queryKey(), null);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== orpc.auth.me.queryKey()[0] });
    },
  });
}

export function useStaff() {
  return useQuery(orpc.auth.listUsers.queryOptions());
}

export function useCreateStaff() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.auth.createUser.mutationOptions(),
    onSuccess: () => qc.invalidateQueries({ queryKey: orpc.auth.listUsers.queryKey() }),
  });
}

export function useSetStaffActive() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.auth.setUserActive.mutationOptions(),
    onSuccess: () => qc.invalidateQueries({ queryKey: orpc.auth.listUsers.queryKey() }),
  });
}

export function useSetupStatus() {
  return useQuery(orpc.auth.setupStatus.queryOptions());
}

export function useSetupOwner() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.auth.setupOwner.mutationOptions(),
    onSuccess: (res) => {
      setToken(res.token);
      qc.setQueryData(orpc.auth.me.queryKey(), res.user);
      qc.invalidateQueries({ queryKey: orpc.auth.setupStatus.queryKey() });
    },
  });
}

export function useEditStaff() {
  const qc = useQueryClient();
  const refresh = () => Promise.all([
    qc.invalidateQueries({ queryKey: orpc.auth.listUsers.queryKey() }),
    qc.invalidateQueries({ queryKey: orpc.auth.me.queryKey() }),
    qc.invalidateQueries({ queryKey: orpc.audit.list.key() }),
  ]);
  const update = useMutation({ ...orpc.auth.updateUser.mutationOptions(), onSuccess: refresh });
  const remove = useMutation({ ...orpc.auth.deleteUser.mutationOptions(), onSuccess: refresh });
  return { update, remove };
}
