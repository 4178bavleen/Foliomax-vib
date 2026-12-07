-- AlterTable: add referenceId nullable first so existing rows can be backfilled safely
ALTER TABLE `Payment`
    ADD COLUMN `planId` INTEGER NULL,
    ADD COLUMN `referenceId` VARCHAR(191) NULL,
    ADD COLUMN `rejectionReason` TEXT NULL,
    ADD COLUMN `submittedAt` DATETIME(3) NULL,
    ADD COLUMN `upiId` VARCHAR(191) NULL,
    ADD COLUMN `upiLink` TEXT NULL,
    ADD COLUMN `utrNumber` VARCHAR(191) NULL,
    ADD COLUMN `verifiedAt` DATETIME(3) NULL,
    ADD COLUMN `verifiedById` INTEGER NULL,
    MODIFY `status` ENUM('CREATED', 'PENDING_VERIFICATION', 'SUCCESS', 'FAILED', 'REJECTED', 'REFUNDED') NOT NULL DEFAULT 'CREATED',
    MODIFY `method` ENUM('CARD', 'UPI', 'NETBANKING', 'WALLET', 'EMI', 'UNKNOWN') NOT NULL DEFAULT 'UPI';

-- Backfill referenceId from legacy razorpayOrderId before dropping legacy columns
UPDATE `Payment`
SET `referenceId` = COALESCE(`razorpayOrderId`, CONCAT('LEGACY_', `id`))
WHERE `referenceId` IS NULL;

-- DropIndex
DROP INDEX `Payment_razorpayOrderId_key` ON `Payment`;

-- DropIndex
DROP INDEX `Payment_razorpayPaymentId_key` ON `Payment`;

-- Enforce NOT NULL on referenceId and drop Razorpay columns
ALTER TABLE `Payment`
    MODIFY COLUMN `referenceId` VARCHAR(191) NOT NULL,
    DROP COLUMN `razorpayOrderId`,
    DROP COLUMN `razorpayPaymentId`,
    DROP COLUMN `razorpaySignature`;

-- CreateIndex
CREATE UNIQUE INDEX `Payment_referenceId_key` ON `Payment`(`referenceId`);

-- CreateIndex
CREATE UNIQUE INDEX `Payment_utrNumber_key` ON `Payment`(`utrNumber`);

-- CreateIndex
CREATE INDEX `Payment_planId_idx` ON `Payment`(`planId`);

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `SubscriptionPlan`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
