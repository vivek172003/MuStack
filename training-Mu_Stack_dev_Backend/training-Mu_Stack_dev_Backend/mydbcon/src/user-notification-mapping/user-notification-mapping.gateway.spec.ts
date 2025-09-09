import { Test, TestingModule } from '@nestjs/testing';
import { UserNotificationMappingGateway } from './user-notification-mapping.gateway';

describe('UserNotificationMappingGateway', () => {
  let gateway: UserNotificationMappingGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserNotificationMappingGateway],
    }).compile();

    gateway = module.get<UserNotificationMappingGateway>(UserNotificationMappingGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });
});
