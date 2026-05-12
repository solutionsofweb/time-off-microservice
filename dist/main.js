"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const app_module_1 = require("./app.module");
const all_exceptions_filter_1 = require("./common/filters/all-exceptions.filter");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    // Enable CORS
    app.enableCors({
        origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
        credentials: true,
    });
    // Global validation pipe
    app.useGlobalPipes(new common_1.ValidationPipe({ transform: true, forbidNonWhitelisted: true }));
    // Global exception filter
    app.useGlobalFilters(new all_exceptions_filter_1.AllExceptionsFilter());
    // Swagger API documentation
    const config = new swagger_1.DocumentBuilder()
        .setTitle('Time-Off Microservice')
        .setDescription('API for managing time-off requests and balances with HCM sync')
        .setVersion('1.0.0')
        .addBearerAuth()
        .addTag('balances', 'Balance management endpoints')
        .addTag('requests', 'Time-off request endpoints')
        .addTag('hcm', 'HCM integration endpoints')
        .addTag('audit', 'Audit and monitoring endpoints')
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, config);
    swagger_1.SwaggerModule.setup('api/docs', app, document);
    const port = process.env.APP_PORT || 3000;
    await app.listen(port);
    console.log(`✅ Time-Off Microservice running on http://localhost:${port}`);
    console.log(`📚 API Documentation available at http://localhost:${port}/api/docs`);
}
bootstrap().catch((err) => {
    console.error('❌ Failed to start application:', err);
    process.exit(1);
});
//# sourceMappingURL=main.js.map