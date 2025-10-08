"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminTimesheetsController = void 0;
const common_1 = require("@nestjs/common");
const users_service_1 = require("./users.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const admin_timesheet_action_dto_1 = require("./admin-timesheet-action.dto");
let AdminTimesheetsController = class AdminTimesheetsController {
    usersService;
    constructor(usersService) {
        this.usersService = usersService;
    }
    validateAdmin(userRole) {
        if (userRole !== 'admin') {
            throw new common_1.ForbiddenException('Acesso restrito a administradores');
        }
    }
    async getStatistics(req) {
        this.validateAdmin(req.user.role);
        return this.usersService.getTimesheetStatistics();
    }
    async getTimesheetList(req, status, userId, weekStart) {
        this.validateAdmin(req.user.role);
        const filters = {};
        if (status)
            filters.status = status;
        if (userId)
            filters.userId = parseInt(userId);
        if (weekStart)
            filters.weekStart = weekStart;
        return this.usersService.getAdminTimesheetList(filters);
    }
    async getTimesheetDetails(req, userId, weekStart) {
        this.validateAdmin(req.user.role);
        return this.usersService.getTimesheetDetails(userId, weekStart);
    }
    async timesheetAction(req, actionDto) {
        this.validateAdmin(req.user.role);
        return this.usersService.adminTimesheetAction(actionDto, req.user.email);
    }
};
exports.AdminTimesheetsController = AdminTimesheetsController;
__decorate([
    (0, common_1.Get)('statistics'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AdminTimesheetsController.prototype, "getStatistics", null);
__decorate([
    (0, common_1.Get)('list'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('userId')),
    __param(3, (0, common_1.Query)('weekStart')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", Promise)
], AdminTimesheetsController.prototype, "getTimesheetList", null);
__decorate([
    (0, common_1.Get)(':userId/:weekStart/details'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('userId', common_1.ParseIntPipe)),
    __param(2, (0, common_1.Param)('weekStart')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, String]),
    __metadata("design:returntype", Promise)
], AdminTimesheetsController.prototype, "getTimesheetDetails", null);
__decorate([
    (0, common_1.Post)('action'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, admin_timesheet_action_dto_1.AdminTimesheetActionDto]),
    __metadata("design:returntype", Promise)
], AdminTimesheetsController.prototype, "timesheetAction", null);
exports.AdminTimesheetsController = AdminTimesheetsController = __decorate([
    (0, common_1.Controller)('admin/timesheets'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [users_service_1.UsersService])
], AdminTimesheetsController);
//# sourceMappingURL=admin-timesheets.controller.js.map