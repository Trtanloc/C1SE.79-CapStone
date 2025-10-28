import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Request } from 'express';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { MessageSender } from '../common/enums/message-sender.enum';

@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get(':conversationId')
  findByConversationId(
    @Param('conversationId') conversationId: string,
    @Req() request: Request,
  ) {
    const tenant = this.assertTenant(request.user as User | undefined);
    const expectedConversationId = this.getTenantConversationId(tenant);
    this.ensureConversationAccess(conversationId, expectedConversationId);
    return this.messagesService.findByConversationId(conversationId);
  }

  @Post()
  create(@Body() createMessageDto: CreateMessageDto, @Req() request: Request) {
    const tenant = this.assertTenant(request.user as User | undefined);
    const expectedConversationId = this.getTenantConversationId(tenant);
    const conversationId = createMessageDto.conversationId ?? expectedConversationId;
    this.ensureConversationAccess(conversationId, expectedConversationId);

    return this.messagesService.create({
      ...createMessageDto,
      conversationId,
      senderId: tenant.id,
      senderType: MessageSender.Tenant,
    });
  }

  private ensureConversationAccess(
    conversationId: string,
    expectedConversationId: string,
  ) {
    if (conversationId !== expectedConversationId) {
      throw new ForbiddenException('You cannot access this conversation.');
    }
  }

  private getTenantConversationId(user: User) {
    return `tenant-${user.id}`;
  }

  private assertTenant(user: User | undefined): User {
    if (!user || user.role !== UserRole.Tenant) {
      throw new ForbiddenException('Only tenants can access this chat history.');
    }
    return user;
  }
}
