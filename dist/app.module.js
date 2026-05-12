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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const schedule_1 = require("@nestjs/schedule");
const entities_1 = require("./database/entities");
const database_config_1 = require("./config/database.config");
const index_1 = require("./modules/index");
let RootController = class RootController {
    root() {
        return {
            service: 'Time-Off Microservice',
            status: 'running',
            version: '1.0.0',
            documentation: '/api/docs',
        };
    }
};
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], RootController.prototype, "root", null);
RootController = __decorate([
    (0, common_1.Controller)()
], RootController);
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        controllers: [RootController],
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: ['.env.local', '.env'],
            }),
            typeorm_1.TypeOrmModule.forRoot((0, database_config_1.databaseConfig)()),
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.TimeOffBalance,
                entities_1.TimeOffRequest,
                entities_1.BalanceAuditTrail,
                entities_1.BalanceConflict,
                entities_1.SyncLog,
            ]),
            schedule_1.ScheduleModule.forRoot(),
            index_1.ModulesModule,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map