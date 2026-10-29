-- AlterTable
ALTER TABLE "comentarios" ADD COLUMN     "duvida_id" INTEGER;

-- AlterTable
ALTER TABLE "servicos" ADD COLUMN     "ordem" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "duvidas" (
    "id" SERIAL NOT NULL,
    "titulo" VARCHAR(120) NOT NULL,
    "texto" VARCHAR(1000) NOT NULL,
    "autor_id" INTEGER NOT NULL,
    "curso_id" INTEGER NOT NULL,
    "semestre" INTEGER,
    "oculto" BOOLEAN NOT NULL DEFAULT false,
    "melhor_resposta_id" INTEGER,
    "criada_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "duvidas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "votos_uteis_duvidas" (
    "duvida_id" INTEGER NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "votos_uteis_duvidas_pkey" PRIMARY KEY ("duvida_id","usuario_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "duvidas_melhor_resposta_id_key" ON "duvidas"("melhor_resposta_id");

-- CreateIndex
CREATE INDEX "duvidas_curso_id_semestre_idx" ON "duvidas"("curso_id", "semestre");

-- CreateIndex
CREATE INDEX "comentarios_duvida_id_idx" ON "comentarios"("duvida_id");

-- AddForeignKey
ALTER TABLE "duvidas" ADD CONSTRAINT "duvidas_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duvidas" ADD CONSTRAINT "duvidas_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "cursos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "duvidas" ADD CONSTRAINT "duvidas_melhor_resposta_id_fkey" FOREIGN KEY ("melhor_resposta_id") REFERENCES "comentarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_duvida_id_fkey" FOREIGN KEY ("duvida_id") REFERENCES "duvidas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votos_uteis_duvidas" ADD CONSTRAINT "votos_uteis_duvidas_duvida_id_fkey" FOREIGN KEY ("duvida_id") REFERENCES "duvidas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votos_uteis_duvidas" ADD CONSTRAINT "votos_uteis_duvidas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
