-- AlterTable
ALTER TABLE "usuarios" DROP COLUMN "foto",
DROP COLUMN "foto_atualizada_em",
DROP COLUMN "foto_oculta",
DROP COLUMN "foto_tipo",
ADD COLUMN     "avatar" TEXT;
