-- AlterTable
ALTER TABLE `resumes` ADD COLUMN `file_name` VARCHAR(200) NULL,
    ADD COLUMN `file_size` INTEGER NULL;

-- CreateTable
CREATE TABLE `resume_files` (
    `resume_id` CHAR(36) NOT NULL,
    `data` MEDIUMBLOB NOT NULL,

    PRIMARY KEY (`resume_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `resume_files` ADD CONSTRAINT `resume_files_resume_id_fkey` FOREIGN KEY (`resume_id`) REFERENCES `resumes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
