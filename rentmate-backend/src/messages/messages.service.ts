import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './entities/message.entity';
import { CreateMessageDto } from './dto/create-message.dto';
import { MessageSender } from '../common/enums/message-sender.enum';

export interface LogMessageInput {
  conversationId: string;
  content: string;
  senderId?: number;
  senderType?: MessageSender;
  mode?: string;
}

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messagesRepository: Repository<Message>,
  ) {}

  async findByConversationId(conversationId: string) {
    return this.messagesRepository.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
    });
  }

  async create(createMessageDto: CreateMessageDto) {
    const message = await this.logMessage({
      conversationId: createMessageDto.conversationId,
      content: createMessageDto.content,
      senderId: createMessageDto.senderId,
      senderType: createMessageDto.senderType ?? MessageSender.Tenant,
      mode: createMessageDto.mode,
    });

    let reply = null;
    if (createMessageDto.replyContent) {
      reply = await this.logMessage({
        conversationId: createMessageDto.conversationId,
        content: createMessageDto.replyContent,
        senderId: createMessageDto.replySenderId,
        senderType: createMessageDto.replySenderType ?? MessageSender.Assistant,
        mode: createMessageDto.mode,
      });
    }

    return { message, reply };
  }

  async logMessage(input: LogMessageInput) {
    const entity = this.messagesRepository.create({
      conversationId: input.conversationId,
      content: input.content,
      senderId: input.senderId,
      senderType: input.senderType ?? MessageSender.Tenant,
      mode: input.mode,
    });
    return this.messagesRepository.save(entity);
  }
}

