import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  getProfile(@CurrentUser() user: any) {
    return this.usersService.getUserProfile(user.sub);
  }

  @Put('profile')
  updateProfile(@CurrentUser() user: any, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.sub, dto);
  }

  @Delete('account')
  @HttpCode(HttpStatus.OK)
  deleteAccount(@CurrentUser() user: any) {
    return this.usersService.deleteAccount(user.sub);
  }

  @Get('stats')
  getUserStats(@CurrentUser() user: any) {
    return this.usersService.getUserStats(user.sub);
  }

  // Address endpoints
  @Get('addresses')
  getAddresses(@CurrentUser() user: any) {
    return this.usersService.getAddresses(user.sub);
  }

  @Get('addresses/:id')
  getAddress(@CurrentUser() user: any, @Param('id') addressId: string) {
    return this.usersService.getAddressById(user.sub, addressId);
  }

  @Post('addresses')
  createAddress(@CurrentUser() user: any, @Body() dto: CreateAddressDto) {
    return this.usersService.createAddress(user.sub, dto);
  }

  @Put('addresses/:id')
  updateAddress(
    @CurrentUser() user: any,
    @Param('id') addressId: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.usersService.updateAddress(user.sub, addressId, dto);
  }

  @Delete('addresses/:id')
  @HttpCode(HttpStatus.OK)
  deleteAddress(@CurrentUser() user: any, @Param('id') addressId: string) {
    return this.usersService.deleteAddress(user.sub, addressId);
  }

  @Put('addresses/:id/set-default')
  setDefaultAddress(@CurrentUser() user: any, @Param('id') addressId: string) {
    return this.usersService.setDefaultAddress(user.sub, addressId);
  }
}
