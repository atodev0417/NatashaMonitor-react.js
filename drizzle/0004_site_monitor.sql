CREATE TABLE `site_monitor_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`monitorUrl` varchar(500) NOT NULL,
	`enabled` boolean NOT NULL DEFAULT true,
	`slowThresholdMs` int NOT NULL DEFAULT 3000,
	`alertOnDown` boolean NOT NULL DEFAULT true,
	`alertOnSlow` boolean NOT NULL DEFAULT false,
	`lastStatus` enum('up','down','slow'),
	`lastCheckedAt` timestamp,
	`lastAlertAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `site_monitor_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `site_monitor_checks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`url` varchar(500) NOT NULL,
	`status` enum('up','down','slow') NOT NULL,
	`responseTimeMs` int NOT NULL,
	`statusCode` int,
	`errorMessage` text,
	`checkedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `site_monitor_checks_id` PRIMARY KEY(`id`)
);
