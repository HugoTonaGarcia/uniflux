-- CreateTable
CREATE TABLE "votos_uteis" (
    "comentario_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "votos_uteis_pkey" PRIMARY KEY ("comentario_id","usuario_id")
);

-- AddForeignKey
ALTER TABLE "votos_uteis" ADD CONSTRAINT "votos_uteis_comentario_id_fkey" FOREIGN KEY ("comentario_id") REFERENCES "comentarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votos_uteis" ADD CONSTRAINT "votos_uteis_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
