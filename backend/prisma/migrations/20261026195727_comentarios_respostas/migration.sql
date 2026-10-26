-- AlterTable
ALTER TABLE "comentarios" ADD COLUMN     "comentario_pai_id" INTEGER;

-- CreateIndex
CREATE INDEX "comentarios_comentario_pai_id_idx" ON "comentarios"("comentario_pai_id");

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_comentario_pai_id_fkey" FOREIGN KEY ("comentario_pai_id") REFERENCES "comentarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
