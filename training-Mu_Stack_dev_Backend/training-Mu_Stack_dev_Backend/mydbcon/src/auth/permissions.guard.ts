import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<number[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      // No specific permissions required, allow
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user?.functions) {
      throw new ForbiddenException('No user functions found');
    }

    const userFunctionIDs = user.functions.map((func: any) => func.functionID);

    const hasPermission = requiredPermissions.every(permissionID => 
      userFunctionIDs.includes(permissionID)
    );

    if (!hasPermission) {
      throw new ForbiddenException('You do not have permission to access this resource.');
    }

    return true;
  }
}
