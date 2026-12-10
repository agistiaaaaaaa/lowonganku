-- CreateTable
CREATE TABLE `applications` (
    `id` CHAR(36) NOT NULL,
    `seeker_id` CHAR(36) NOT NULL,
    `vacancy_id` CHAR(36) NOT NULL,
    `company_id` CHAR(36) NOT NULL,
    `resume_id` CHAR(36) NULL,
    `cover_letter` TEXT NULL,
    `status` ENUM('PENDING', 'REVIEWED', 'ACCEPTED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `applied_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `applications_company_id_status_idx`(`company_id`, `status`),
    INDEX `applications_vacancy_id_idx`(`vacancy_id`),
    UNIQUE INDEX `applications_seeker_id_vacancy_id_key`(`seeker_id`, `vacancy_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `application_histories` (
    `id` CHAR(36) NOT NULL,
    `application_id` CHAR(36) NOT NULL,
    `from_status` ENUM('PENDING', 'REVIEWED', 'ACCEPTED', 'REJECTED') NULL,
    `to_status` ENUM('PENDING', 'REVIEWED', 'ACCEPTED', 'REJECTED') NOT NULL,
    `note` VARCHAR(500) NULL,
    `changed_by_id` CHAR(36) NOT NULL,
    `changed_by_role` VARCHAR(20) NOT NULL,
    `changed_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `application_histories_application_id_idx`(`application_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `application_histories` ADD CONSTRAINT `application_histories_application_id_fkey` FOREIGN KEY (`application_id`) REFERENCES `applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

