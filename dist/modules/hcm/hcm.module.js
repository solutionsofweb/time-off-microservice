"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HcmModule = void 0;
const common_1 = require("@nestjs/common");
const axios_1 = require("@nestjs/axios");
const typeorm_1 = require("@nestjs/typeorm");
const entities_1 = require("../../database/entities");
const balance_module_1 = require("../balance/balance.module");
const hcm_integration_service_1 = require("./hcm-integration.service");
const hcm_controller_1 = require("./hcm.controller");
let HcmModule = class HcmModule {
};
exports.HcmModule = HcmModule;
exports.HcmModule = HcmModule = __decorate([
    (0, common_1.Module)({
        imports: [
            balance_module_1.BalanceModule,
            axios_1.HttpModule.register({
                timeout: 10000,
                maxRedirects: 5,
            }),
            typeorm_1.TypeOrmModule.forFeature([entities_1.TimeOffBalance, entities_1.SyncLog, entities_1.BalanceConflict]),
        ],
        controllers: [hcm_controller_1.HcmController],
        providers: [hcm_integration_service_1.HcmIntegrationService],
        exports: [hcm_integration_service_1.HcmIntegrationService],
    })
], HcmModule);
//# sourceMappingURL=hcm.module.js.map