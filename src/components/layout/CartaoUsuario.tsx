"use client";

import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import LogoutOutlined from "@mui/icons-material/LogoutOutlined";
import Separado from "@/components/Separado";
import { useSair } from "@/features/auth/hooks/useSair";
import { ROTULO_DO_PAPEL, type UsuarioSessao } from "@/features/auth/types";

interface CartaoUsuarioProps {
  usuario: UsuarioSessao;
}

/** Nome, papel e o botão Sair. Usado no rodapé do menu (desktop) e no menu do celular. */
export default function CartaoUsuario({ usuario }: CartaoUsuarioProps) {
  const sair = useSair();
  const saindo = sair.isPending || sair.isSuccess;

  return (
    <div className="flex flex-col gap-3">
      <div className="min-w-0">
        <Typography variant="subtitle2" component="p" className="truncate font-bold" title={usuario.nome}>
          {usuario.nome}
        </Typography>
        <Typography variant="caption" color="text.secondary" component="p">
          <Separado partes={[ROTULO_DO_PAPEL[usuario.papel], usuario.base.nome]} />
        </Typography>
      </div>
      <Button
        variant="outlined"
        color="secondary"
        fullWidth
        startIcon={<LogoutOutlined />}
        loading={saindo}
        onClick={() => sair.mutate()}
      >
        Sair
      </Button>
      {sair.isError && (
        <Typography variant="caption" color="error" role="alert">
          {sair.error.mensagem}
        </Typography>
      )}
    </div>
  );
}
